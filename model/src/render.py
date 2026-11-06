"""Render native CAD tessellations and sections without a viewer service."""

import matplotlib

matplotlib.use("Agg")
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from build123d import Plane, section
from matplotlib.collections import PolyCollection
from matplotlib.colors import to_rgb
from matplotlib.patches import Patch
from PIL import Image, ImageDraw, ImageFont


def mesh(shape, tolerance=0.15):
    vertices, triangles = shape.tessellate(tolerance, 0.15)
    points = np.array([(v.X, v.Y, v.Z) for v in vertices])
    return points[np.array(triangles)]


def view(model, meshes, path, opened=False):
    """Orthographic software rasterization with per-pixel depth, in CAD units."""
    hidden = {"front", "display glass", "display active surface"} if opened else set()
    visible = [item for item in model.items if item.name not in hidden]
    triangles = np.concatenate([meshes[item.name] for item in visible])
    colors = np.concatenate(
        [np.tile(to_rgb(item.color), (len(meshes[item.name]), 1)) for item in visible]
    )
    direction = np.array([1.0, -1.0, 0.75])
    direction /= np.linalg.norm(direction)
    right = np.cross([0.0, 0.0, 1.0], direction)
    right /= np.linalg.norm(right)
    up = np.cross(direction, right)
    projected = triangles @ np.stack([right, up, direction], axis=1)
    low = projected[:, :, :2].min(axis=(0, 1))
    high = projected[:, :, :2].max(axis=(0, 1))
    width, height = 900, 1100
    span = high - low
    scale = min((width - 80) / span[0], (height - 120) / span[1])
    projected[:, :, 0] = (projected[:, :, 0] - low[0]) * scale + (
        width - span[0] * scale
    ) / 2
    projected[:, :, 1] = (
        (high[1] - projected[:, :, 1]) * scale
        + 70
        + (height - 120 - span[1] * scale) / 2
    )
    normals = np.cross(
        triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0]
    )
    lengths = np.linalg.norm(normals, axis=1)
    normals /= np.maximum(lengths[:, None], 1e-15)
    light = np.array([-0.4, -0.6, 1.0])
    light /= np.linalg.norm(light)
    shades = 0.55 + 0.45 * np.maximum(normals @ light, 0)
    colors = np.clip(colors * shades[:, None] * 255, 0, 255).astype(np.uint8)
    pixels = np.full((height, width, 3), [243, 245, 247], dtype=np.uint8)
    depth = np.full((height, width), -np.inf)

    # Pixel-center barycentric tests also handle tiny cylindrical facets.
    # No face or part ordering can override a nearer physical surface.
    for triangle, color in zip(projected, colors):
        x0, y0, z0 = triangle[0]
        x1, y1, z1 = triangle[1]
        x2, y2, z2 = triangle[2]
        denominator = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(denominator) < 1e-12:
            continue
        left = max(0, int(np.ceil(min(x0, x1, x2) - 0.5)))
        right_edge = min(width - 1, int(np.floor(max(x0, x1, x2) - 0.5)))
        top = max(0, int(np.ceil(min(y0, y1, y2) - 0.5)))
        bottom = min(height - 1, int(np.floor(max(y0, y1, y2) - 0.5)))
        if left > right_edge or top > bottom:
            continue
        x = np.arange(left, right_edge + 1)[None, :] + 0.5
        y = np.arange(top, bottom + 1)[:, None] + 0.5
        a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / denominator
        b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / denominator
        c = 1 - a - b
        z = a * z0 + b * z1 + c * z2
        previous = depth[top : bottom + 1, left : right_edge + 1]
        nearer = (a >= -1e-9) & (b >= -1e-9) & (c >= -1e-9) & (z > previous)
        previous[nearer] = z[nearer]
        pixels[top : bottom + 1, left : right_edge + 1][nearer] = color
    image = Image.fromarray(pixels)
    font = ImageFont.truetype(
        str(Path(matplotlib.get_data_path()) / "fonts/ttf/DejaVuSans.ttf"), 23
    )
    title = (
        "Locus - front and glass removed" if opened else "Locus - local build123d model"
    )
    draw = ImageDraw.Draw(image)
    draw.text(
        ((width - draw.textlength(title, font=font)) / 2, 24),
        title,
        fill="#20272c",
        font=font,
    )
    image.save(path)


def cross_section(model, path, longitudinal=False):
    if longitudinal:
        plane = Plane(origin=(-0.46, 0, 0), x_dir=(0, 1, 0), z_dir=(1, 0, 0))

        def coordinate(point):
            return point.Y, point.Z

        title = "Longitudinal section - direct factory FPC, PCB and battery"
        xlabel = "Y (mm)"
    else:
        plane = Plane(origin=(0, -17.2, 0), x_dir=(1, 0, 0), z_dir=(0, -1, 0))

        def coordinate(point):
            return point.X, point.Z

        title = "Body section - screen / PCB / battery"
        xlabel = "X (mm)"
    fig, ax = plt.subplots(figsize=(14, 4), facecolor="#f3f5f7")
    ax.set_facecolor("#f3f5f7")
    legend = []
    for item in model.items:
        cut = section(item.shape, section_by=plane)
        if not cut.faces():
            continue
        for face in cut.faces():
            vertices, triangles = face.tessellate(0.03, 0.1)
            points = [coordinate(v) for v in vertices]
            polygons = [[points[i] for i in triangle] for triangle in triangles]
            ax.add_collection(
                PolyCollection(polygons, facecolor=item.color, edgecolor="none")
            )
            for edge in face.edges():
                points = [coordinate(edge.position_at(i / 24)) for i in range(25)]
                ax.plot(*zip(*points), color="#303840", linewidth=0.55)
        if item.name in {
            "battery",
            "PCB",
            "display glass",
            "factory display FPC",
            "DAN-F10N",
        }:
            legend.append(
                Patch(facecolor=item.color, edgecolor="#303840", label=item.name)
            )
    ax.autoscale_view()
    ax.set_aspect("equal")
    ax.set(xlabel=xlabel, ylabel="Z (mm)", title=title)
    ax.grid(color="#d4dce2", linewidth=0.4)
    if legend:
        ax.legend(
            handles=legend,
            loc="upper center",
            bbox_to_anchor=(0.5, -0.22),
            ncol=len(legend),
            frameon=False,
        )
    fig.savefig(path, dpi=150, bbox_inches="tight", facecolor=fig.get_facecolor())
    plt.close(fig)


def render_model(model, output):
    meshes = {item.name: mesh(item.shape) for item in model.items}
    view(model, meshes, output / "assembly.png")
    view(model, meshes, output / "open.png", opened=True)
    cross_section(model, output / "section-body.png")
    cross_section(model, output / "section-longitudinal.png", longitudinal=True)
