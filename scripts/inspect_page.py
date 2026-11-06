import json
import sys

with open('rmo figma', 'r', encoding='utf-8') as f:
    data = json.load(f)

def get_color(fills):
    if not fills:
        return ""
    for f in fills:
        if "actualValue" in f and "color" in f["actualValue"]:
            return f["actualValue"]["color"].get("hex", "")
        if "color" in f:
            c = f["color"]
            return '#{:02x}{:02x}{:02x}'.format(int(round(c.get('r',0)*255)), int(round(c.get('g',0)*255)), int(round(c.get('b',0)*255)))
    return ""

def dump_nodes(node, parent_bbox=None, prefix=""):
    name = node.get("name", "")
    ntype = node.get("type", "")
    bbox = node.get("absoluteBoundingBox", {})
    w = bbox.get("width", node.get("width", 0))
    h = bbox.get("height", node.get("height", 0))
    rel_x = 0
    rel_y = 0
    if parent_bbox and bbox:
        rel_x = bbox.get("x", 0) - parent_bbox.get("x", 0)
        rel_y = bbox.get("y", 0) - parent_bbox.get("y", 0)
    elif bbox:
        rel_x = bbox.get("x", 0)
        rel_y = bbox.get("y", 0)

    rad = node.get("cornerRadius", 0)
    color = get_color(node.get("fills", []))
    stroke = get_color(node.get("strokes", []))
    sw = node.get("strokeWeight", 0)
    text = repr(node.get("characters", "")) if "characters" in node else ""
    font = ""
    if "fontSize" in node:
        font = f" {node.get('fontSize')}px/{node.get('fontName', {}).get('style', '')} family={node.get('fontName', {}).get('family', '')}"
    
    print(f"{prefix}{name} [{ntype}] rel=({rel_x:.1f}, {rel_y:.1f}) size=({w:.1f}x{h:.1f}) rad={rad} fill={color} stroke={stroke}({sw}px){font} {text}")
    for c in node.get("children", []):
        dump_nodes(c, bbox if bbox else parent_bbox, prefix + "  ")

if __name__ == "__main__":
    target = sys.argv[1].lower() if len(sys.argv) > 1 else ""
    for s in data["children"]:
        if target in s["name"].lower():
            print(f"=== {s['name']} ({s.get('width')}x{s.get('height')}) ===")
            dump_nodes(s, s.get("absoluteBoundingBox"))
