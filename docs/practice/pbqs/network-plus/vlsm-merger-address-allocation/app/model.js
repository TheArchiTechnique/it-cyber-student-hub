(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VLSMMerger = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const scenarios = [
      {
        parent: "10.72.0.0/16",
        growthPercent: 20,
        copy: "Northstar Systems has acquired Meridian Field Services and Harbor Research Group. The three organizations will share Northstar's private IPv4 address space, but each organization must remain in a separate routed subnet. The network architect requires Variable Length Subnet Masking so address space is not wasted.",
        companies: [
          { name: "Northstar Systems", note: "Acquiring organization", devices: 8900 },
          { name: "Meridian Field Services", note: "Acquired organization", devices: 470 },
          { name: "Harbor Research Group", note: "Acquired organization", devices: 58 }
        ]
      },
      {
        parent: "172.22.0.0/16",
        growthPercent: 90,
        copy: "Summit Logistics Group is consolidating Alpine Dispatch and Redstone Analytics into a shared enterprise network. Each business unit must use a separate routed subnet. The design must support future expansion while conserving the available private IPv4 space through VLSM.",
        companies: [
          { name: "Summit Logistics Group", note: "Acquiring organization", devices: 5200 },
          { name: "Alpine Dispatch", note: "Acquired organization", devices: 930 },
          { name: "Redstone Analytics", note: "Acquired organization", devices: 135 }
        ]
      },
      {
        parent: "192.168.64.0/18",
        growthPercent: 75,
        copy: "Crestview Health Technologies is integrating Bluewater Clinical Services and Juniper Records Management. All three organizations will use one assigned private address block, but their devices must remain segmented into separate routed networks. The administrator must use VLSM and preserve as much unallocated space as possible.",
        companies: [
          { name: "Crestview Health Technologies", note: "Acquiring organization", devices: 2100 },
          { name: "Bluewater Clinical Services", note: "Acquired organization", devices: 620 },
          { name: "Juniper Records Management", note: "Acquired organization", devices: 180 }
        ]
      }
    ];

  function ipToInt(ip) {
    if (typeof ip !== 'string' || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) throw new Error('Invalid IPv4 address.');
    const octets = ip.split('.').map(Number);
    if (octets.some(octet => octet > 255)) throw new Error('Invalid IPv4 octet.');
    return octets.reduce((value, octet) => value * 256 + octet, 0);
  }

  function intToIp(value) {
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) throw new Error('IPv4 address is out of range.');
    return [24, 16, 8, 0].map(bits => Math.floor(value / 2 ** bits) % 256).join('.');
  }

  function blockSize(prefix) {
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error('Invalid CIDR prefix.');
    return 2 ** (32 - prefix);
  }

  function networkStart(address, prefix) {
    return Math.floor(address / blockSize(prefix)) * blockSize(prefix);
  }

  function parseCidr(cidr) {
    if (typeof cidr !== 'string' || !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(cidr)) throw new Error('Invalid CIDR notation.');
    const [ip, prefixText] = cidr.split('/');
    const prefix = Number(prefixText), start = ipToInt(ip);
    if (networkStart(start, prefix) !== start) throw new Error('Parent network must begin on a valid boundary.');
    return { ip, prefix, start };
  }

  function smallestPrefix(hostRequirement) {
    if (!Number.isSafeInteger(hostRequirement) || hostRequirement < 1 || hostRequirement > 2 ** 32 - 2) throw new Error('Invalid host requirement.');
    let hostBits = 2;
    while (2 ** hostBits - 2 < hostRequirement) hostBits += 1;
    return 32 - hostBits;
  }

  function projectedHosts(devices, growthPercent) {
    if (!Number.isSafeInteger(devices) || devices < 1 || !Number.isSafeInteger(growthPercent) || growthPercent < 0) throw new Error('Use positive whole device counts and nonnegative whole growth percentages.');
    const numerator = devices * (100 + growthPercent);
    if (!Number.isSafeInteger(numerator + 99)) throw new Error('Host calculation exceeds safe integer precision.');
    // Integer percentage arithmetic avoids values such as 100 * 1.1 = 110.00000000000001.
    return Math.floor((numerator + 99) / 100);
  }

  function shuffle(values, random = Math.random) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function unique(values) {
    return [...new Set(values.filter(value => value !== '' && value !== null && value !== undefined))];
  }

  function clampPrefix(prefix) { return Math.max(8, Math.min(30, prefix)); }

  function buildScenario(source) {
    const parent = parseCidr(source.parent), parentEnd = parent.start + blockSize(parent.prefix) - 1;
    let cursor = parent.start;
    const companies = source.companies.map((company, originalIndex) => {
      const projected = projectedHosts(company.devices, source.growthPercent);
      const prefix = smallestPrefix(projected), size = blockSize(prefix);
      return { ...company, originalIndex, projected, exactProjected: company.devices * (100 + source.growthPercent) / 100,
        prefix, hostBits: 32 - prefix, size, usable: size - 2 };
    });
    // Allocate a sorted copy, leaving the approved organization display order unchanged.
    const allocationOrder = [...companies].sort((a, b) => b.size - a.size || a.originalIndex - b.originalIndex);
    allocationOrder.forEach((company, index) => {
      const start = networkStart(cursor + company.size - 1, company.prefix), broadcast = start + company.size - 1;
      if (start < parent.start || broadcast > parentEnd) throw new Error('Scenario allocations exceed the parent address block.');
      Object.assign(company, { start, broadcast, first: start + 1, last: broadcast - 1,
        cidr: `${intToIp(start)}/${company.prefix}`, mask: intToIp(2 ** 32 - company.size),
        previousBroadcast: index ? allocationOrder[index - 1].broadcast : null });
      cursor = broadcast + 1;
    });
    return { ...source, growthMultiplier: 1 + source.growthPercent / 100, parentStart: parent.start,
      parentEnd, parentPrefix: parent.prefix, companies };
  }
    function buildSubnetOptions(company, allCompanies, scenario, random = Math.random) {
      const p = company.prefix;
      const s = company.start;
      const size = company.size;
      const candidates = [
        company.cidr,
        `${intToIp(s)}/${clampPrefix(p - 1)}`,
        `${intToIp(s)}/${clampPrefix(p - 2)}`,
        `${intToIp(s)}/${clampPrefix(p + 1)}`,
        `${intToIp(s)}/${clampPrefix(p + 2)}`,
        `${intToIp(s + Math.floor(size / 2))}/${p}`,
        `${intToIp(s + Math.floor(size / 4))}/${p}`,
        `${intToIp(Math.max(scenario.parentStart, s - size))}/${p}`,
        `${intToIp(Math.min(scenario.parentEnd, s + size))}/${p}`,
        `${intToIp(Math.min(scenario.parentEnd, s + (size * 2)))}/${p}`,
        `${intToIp(scenario.parentStart)}/${p}`,
        `${intToIp(scenario.parentStart)}/${scenario.parentPrefix}`
      ];

      allCompanies.forEach(other => {
        if (other.cidr !== company.cidr) {
          candidates.push(other.cidr);
          candidates.push(`${intToIp(other.start)}/${p}`);
        }
      });

      const parentSpan = scenario.parentEnd - scenario.parentStart + 1;
      let multiplier = 3;
      while (unique(candidates).length < 15 && multiplier < 100) {
        const step = Math.max(1, Math.floor(size / 3));
        const candidate = scenario.parentStart + ((step * multiplier) % parentSpan);
        candidates.push(`${intToIp(candidate)}/${p}`);
        candidates.push(`${intToIp(candidate)}/${clampPrefix(p + ((multiplier % 5) - 2))}`);
        multiplier += 1;
      }

      for (let prefix = 8; unique(candidates).length < 15 && prefix <= 30; prefix += 1) {
        candidates.push(`${intToIp(s)}/${prefix}`);
      }

      return shuffle(unique(candidates).slice(0, 15), random);
    }

    function buildBoundaryOptions(company, allCompanies, scenario, type, random = Math.random) {
      const answer = type === "start" ? company.start : company.broadcast;
      const values = [
        answer,
        company.start,
        company.broadcast,
        company.first,
        company.last,
        company.first + 1,
        company.last - 1,
        Math.max(scenario.parentStart, company.start - 1),
        Math.min(scenario.parentEnd, company.broadcast + 1)
      ];

      allCompanies.forEach(other => {
        if (other.start !== company.start) {
          values.push(other.start, other.first, other.last, other.broadcast);
        }
      });

      let offset = 3;
      while (unique(values).length < 12) {
        values.push(
          Math.min(scenario.parentEnd, answer + offset),
          Math.max(scenario.parentStart, answer - offset)
        );
        offset += 3;
      }

      return shuffle(unique(values).slice(0, 12).map(intToIp), random);
    }


  function grade(scenario, selections) {
    const status = (actual, expected) => !actual ? 'unanswered' : actual === expected ? 'correct' : 'incorrect';
    const rows = scenario.companies.map((company, index) => {
      const selection = selections[index] || {};
      return { subnet: status(selection.subnet, company.cidr), first: status(selection.first, intToIp(company.start)),
        last: status(selection.last, intToIp(company.broadcast)) };
    });
    const coreScore = rows.filter(row => row.subnet === 'correct').length;
    const coreUnanswered = rows.filter(row => row.subnet === 'unanswered').length;
    const bonuses = rows.flatMap(row => [row.first, row.last]);
    return { rows, coreScore, coreTotal: rows.length, coreUnanswered, coreComplete: coreScore === rows.length,
      bonusScore: bonuses.filter(value => value === 'correct').length, bonusTotal: bonuses.length,
      bonusUnanswered: bonuses.filter(value => value === 'unanswered').length,
      bonusIncorrect: bonuses.filter(value => value === 'incorrect').length };
  }

  return { scenarios, ipToInt, intToIp, parseCidr, blockSize, networkStart, smallestPrefix,
    projectedHosts, buildScenario, buildSubnetOptions, buildBoundaryOptions, grade };
});
