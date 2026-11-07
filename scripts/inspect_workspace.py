import json

with open('rmo figma', 'r', encoding='utf-8') as f:
    data = json.load(f)

for s in data['children']:
    if s['name'] == 'Sales Performance Dashboard':
        for c in s.get('children', []):
            if c.get('name') == 'Workspace':
                for page_child in c.get('children', []):
                    print("PAGE CHILD:", page_child.get('name'), page_child.get('width'), page_child.get('height'))
                    for sub in page_child.get('children', []):
                        print("   SUB:", sub.get('name'), sub.get('width'), sub.get('height'))
                        for sub2 in sub.get('children', []):
                            print("      SUB2:", sub2.get('name'), sub2.get('width'), sub2.get('height'))

