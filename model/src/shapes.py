"""Shared solid primitives."""

from build123d import Box, Cylinder, Pos, RectangleRounded, extrude


def block(x0, x1, y0, y1, z0, z1):
    return Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * Box(
        x1 - x0, y1 - y0, z1 - z0
    )


def pin(x, y, z0, z1, radius):
    return Pos(x, y, (z0 + z1) / 2) * Cylinder(radius, z1 - z0)


def round_prism(width, length, radius, y, z0, z1):
    return Pos(0, y, z0) * extrude(
        RectangleRounded(width, length, radius), amount=z1 - z0
    )


def profile(p, inset=0):
    return Pos(0, p.center_y) * RectangleRounded(
        p.width - 2 * inset, p.length - 2 * inset, p.corner - inset
    )


def prism(sketch, z0, z1):
    return Pos(0, 0, z0) * extrude(sketch, amount=z1 - z0)
