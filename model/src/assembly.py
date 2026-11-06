"""Build the complete screen / PCB / pouch assembly."""

from dataclasses import dataclass, field

from battery import add_battery
from build123d import Color, Compound, Pos, Rot, Shape, Vector, Wire
from dimensions import Parameters
from display import add_display
from electronics import add_electronics
from enclosure import make_shell, mount_board


@dataclass
class Item:
    name: str
    shape: Shape
    color: str
    kind: str = "reference"

    def __post_init__(self):
        self.shape.label = self.name
        self.shape.color = Color(self.color)


@dataclass
class Model:
    parameters: Parameters
    items: list[Item] = field(default_factory=list)
    fastener_allowances: dict[frozenset[str], Shape] = field(default_factory=dict)
    probes: dict[str, Shape] = field(default_factory=dict)
    flex_spine: Wire | None = None
    insertion_tip: Vector | None = None

    def add(self, name, shape, color, kind="reference"):
        self.items.append(Item(name, shape, color, kind))
        return shape

    def get(self, name):
        return next(item.shape for item in self.items if item.name == name)

    def assembly(self):
        return Compound(label="Locus", children=[item.shape for item in self.items])

    def printable_case(self, spacing=10.0):
        """Lay out both case halves outside-face down in one build plate file."""
        p = self.parameters
        offset = (p.width + spacing) / 2
        rear = Pos(-offset, 0, 0) * self.get("rear")
        front = Pos(offset, 0, p.body_top) * Rot(180, 0, 0) * self.get("front")
        rear.label = "rear"
        front.label = "front"
        return Compound(label="Locus printable case", children=[rear, front])


def make_model(p: Parameters | None = None):
    if p is None:
        p = Parameters()
    m = Model(p)
    rear, front = make_shell(m)
    rear, front, pcb = mount_board(m, rear, front)
    add_battery(m)
    front, pcb = add_display(m, front, pcb)
    rear, front, pcb = add_electronics(m, rear, front, pcb)
    m.add("PCB", pcb, "#27745b")
    m.add("rear", rear, "#7c8a91", "printed")
    m.add("front", front, "#bec8c9", "printed")
    return m
