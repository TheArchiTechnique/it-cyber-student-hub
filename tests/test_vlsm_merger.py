"""Independent IPv4 and lesson arithmetic checks using Decimal and ipaddress."""
import ipaddress
import json
import unittest
from decimal import Decimal, ROUND_CEILING
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ACTIVITY = ROOT / 'docs/practice/pbqs/network-plus/vlsm-merger-address-allocation/app'


class LessonTables(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tables = {}
        self.table = self.row = self.cell = None
        self.sections = []
        self.lesson_text = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'section':
            self.sections.append(attrs.get('id'))
        if tag == 'table' and attrs.get('id'):
            self.table = attrs['id']
            self.tables[self.table] = []
        elif self.table and tag == 'tr':
            self.row = []
        elif self.row is not None and tag in ('th', 'td'):
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
        if 'lesson' in self.sections:
            self.lesson_text.append(data)

    def handle_endtag(self, tag):
        if tag in ('th', 'td') and self.cell is not None:
            self.row.append(' '.join(''.join(self.cell).split()))
            self.cell = None
        elif tag == 'tr' and self.table and self.row is not None:
            self.tables[self.table].append(self.row)
            self.row = None
        elif tag == 'table':
            self.table = None
        elif tag == 'section':
            self.sections.pop()


class VLSMMergerTests(unittest.TestCase):
    def setUp(self):
        self.fixtures = json.loads((ROOT / 'tests/fixtures/vlsm-merger.json').read_text())
        self.html = (ACTIVITY / 'index.html').read_text()
        self.lesson = LessonTables(self.html)

    def test_nine_allocations_and_remaining_space(self):
        remaining = [
            (48000, '10.72.68.128', '10.72.255.255'),
            (46592, '172.22.74.0', '172.22.255.255'),
            (9728, '192.168.90.0', '192.168.127.255'),
        ]
        private = [ipaddress.ip_network(c) for c in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')]
        self.assertEqual(len(self.fixtures), 3)
        for scenario, (free_count, free_start, free_end) in zip(self.fixtures, remaining):
            parent = ipaddress.ip_network(scenario['parent'], strict=True)
            self.assertTrue(any(parent.subnet_of(block) for block in private))
            networks = []
            cursor = int(parent.network_address)
            previous_size = parent.num_addresses
            self.assertEqual(len(scenario['companies']), 3)
            for row in scenario['companies']:
                with self.subTest(organization=row['name']):
                    exact = Decimal(row['devices']) * (100 + Decimal(scenario['growthPercent'])) / 100
                    hosts = int(exact.to_integral_value(rounding=ROUND_CEILING))
                    self.assertEqual(row['projected'], hosts)
                    size = max(4, 1 << (hosts + 1).bit_length())
                    prefix = 32 - (size.bit_length() - 1)
                    network = ipaddress.ip_network((cursor, prefix), strict=True)
                    self.assertEqual(row['cidr'], str(network))
                    self.assertEqual(row['mask'], str(network.netmask))
                    self.assertEqual(row['hostBits'], 32 - prefix)
                    self.assertEqual(row['size'], network.num_addresses)
                    self.assertEqual(row['usable'], network.num_addresses - 2)
                    for field, address in [('network', network.network_address), ('first', network.network_address + 1),
                                           ('last', network.broadcast_address - 1), ('broadcast', network.broadcast_address)]:
                        self.assertEqual(row[field], str(address))
                    self.assertTrue(network.subnet_of(parent))
                    self.assertLessEqual(network.num_addresses, previous_size)
                    self.assertGreaterEqual(network.num_addresses - 2, hosts)
                    self.assertLess(network.num_addresses // 2 - 2, hosts)
                    self.assertEqual(int(network.network_address), cursor)
                    self.assertFalse(any(network.overlaps(other) for other in networks))
                    # The smallest sufficient capacity fixes the prefix; lowest contiguous allocation fixes the start.
                    sufficient = [p for p in range(parent.prefixlen, 31) if (1 << (32-p)) - 2 >= hosts]
                    self.assertEqual(max(sufficient), prefix)
                    networks.append(network)
                    previous_size = network.num_addresses
                    cursor = int(network.broadcast_address) + 1
            self.assertEqual(parent.num_addresses - sum(n.num_addresses for n in networks), free_count)
            self.assertEqual(str(ipaddress.ip_address(cursor)), free_start)
            self.assertEqual(str(parent.broadcast_address), free_end)
            free_blocks = list(ipaddress.summarize_address_range(ipaddress.ip_address(cursor), parent.broadcast_address))
            self.assertEqual(sum(block.num_addresses for block in free_blocks), free_count)

    def test_all_fifteen_capacity_rows(self):
        rows = self.lesson.tables['capacity-table'][1:]
        self.assertEqual(len(rows), 15)
        for row, prefix in zip(rows, range(16, 31)):
            network = ipaddress.ip_network(f'0.0.0.0/{prefix}')
            self.assertEqual(row, [f'/{prefix}', str(network.netmask), str(32-prefix),
                                   f'{network.num_addresses:,}', f'{network.num_addresses-2:,}'])

    def test_worked_example_growth_boundaries_and_diagram(self):
        parent = ipaddress.ip_network('10.48.12.0/22')
        requirement_rows = self.lesson.tables['worked-requirements'][1:]
        allocation_rows = self.lesson.tables['worked-allocations'][1:]
        self.assertEqual(len(requirement_rows), 3)
        self.assertEqual(len(allocation_rows), 3)
        cursor = int(parent.network_address)
        allocated = 0
        assessment_counts = {c['devices'] for s in self.fixtures for c in s['companies']}
        assessment_growth = {s['growthPercent'] for s in self.fixtures}
        self.assertNotIn(str(parent), {s['parent'] for s in self.fixtures})
        for requirement, allocation in zip(requirement_rows, allocation_rows):
            name, current, percent, projection, selected, smaller = requirement
            current, percent = int(current), int(percent.rstrip('%'))
            multiplier = 1 + Decimal(percent) / 100
            exact = current * multiplier
            hosts = int(exact.to_integral_value(rounding=ROUND_CEILING))
            self.assertEqual(projection, f'{current} × {multiplier:.2f} = {exact.normalize():f}')
            self.assertNotIn(current, assessment_counts)
            self.assertNotIn(percent, assessment_growth)
            network = ipaddress.ip_network(allocation[1], strict=True)
            self.assertEqual(allocation, [name, str(network), str(network.network_address+1),
                                          str(network.broadcast_address-1), str(network.broadcast_address)])
            self.assertEqual(selected, f'/{network.prefixlen}: {network.num_addresses-2} usable')
            self.assertEqual(smaller, f'/{network.prefixlen+1}: {network.num_addresses//2-2} < {hosts}')
            self.assertTrue(network.subnet_of(parent))
            self.assertEqual(int(network.network_address), cursor)
            self.assertGreaterEqual(network.num_addresses-2, hosts)
            self.assertLess(network.num_addresses//2-2, hosts)
            cursor = int(network.broadcast_address)+1
            allocated += network.num_addresses
        self.assertEqual(allocated, 704)
        self.assertEqual(parent.num_addresses-allocated, 320)
        blocks = list(ipaddress.summarize_address_range(ipaddress.ip_address(cursor), parent.broadcast_address))
        self.assertEqual([str(block) for block in blocks], ['10.48.14.192/26', '10.48.15.0/24'])
        for address in ('10.48.12.0', '10.48.12.1', '10.48.13.254', '10.48.13.255'):
            self.assertIn(f'<code>{address}</code>', self.html)
        self.assertIn('73 × 1.30 = 94.9', self.html)
        lesson_text = ' '.join(self.lesson.lesson_text)
        for scenario in self.fixtures:
            for company in scenario['companies']:
                self.assertNotIn(company['cidr'], lesson_text, 'Worked examples must not disclose assessment answers')


if __name__ == '__main__':
    unittest.main()
