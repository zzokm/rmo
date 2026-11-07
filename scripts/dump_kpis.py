import json

with open('rmo figma', 'r', encoding='utf-8') as f:
    data = json.load(f)

for s in data['children']:
    if s['name'] == 'Sales Performance Dashboard':
        for c in s['children']:
            if c.get('name') == 'Workspace':
                for pc in c.get('children', []):
                    if pc.get('name') == 'Page content':
                        for sub in pc.get('children', []):
                            if sub.get('name') == 'Performance indicators':
                                for card_idx, card in enumerate(sub.get('children', [])):
                                    print(f"=== CARD {card_idx}: {card.get('name')} size=({card.get('width')}x{card.get('height')})")
                                    def dump(n, d=1):
                                        t = repr(n.get('characters', '')) if 'characters' in n else ''
                                        print(f"{'  '*d}- {n.get('name')} [{n.get('type')}] {t}")
                                        for ch in n.get('children', []):
                                            dump(ch, d+1)
                                    dump(card)

