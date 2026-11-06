"""Build and check the local model; no CAD service or API account is used."""

import argparse
import json
import tempfile
from pathlib import Path

from assembly import make_model
from build123d import export_gltf, export_step, export_stl, import_step
from checks import validate
from dimensions import Parameters


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output", type=Path, default=Path(__file__).resolve().parents[1] / "build"
    )
    parser.add_argument("--check-only", action="store_true")
    parser.add_argument("--no-images", action="store_true")
    parser.add_argument("--preview-only", action="store_true")
    args = parser.parse_args()
    model = make_model(Parameters())
    report = validate(model)
    print(json.dumps(report, indent=2))
    if args.check_only:
        return
    args.output.mkdir(parents=True, exist_ok=True)
    if args.preview_only:
        with tempfile.NamedTemporaryFile(
            dir=args.output, suffix=".glb", delete=False
        ) as stream:
            temporary = Path(stream.name)
        try:
            if not export_gltf(
                model.assembly(),
                temporary,
                binary=True,
                linear_deflection=0.15,
                angular_deflection=0.15,
            ):
                raise RuntimeError("Preview export failed")
            temporary.replace(args.output / "preview.glb")
        finally:
            temporary.unlink(missing_ok=True)
        print(f"Published preview to {args.output / 'preview.glb'}")
        return
    # Export roots before attaching them to the assembly tree. A leaf with
    # an external parent is skipped by build123d's standalone STEP exporter.
    for item in model.items:
        if item.kind == "printed":
            stem = item.name.replace(" ", "-")
            export_step(item.shape, args.output / f"{stem}.step")
            if not export_stl(
                item.shape,
                args.output / f"{stem}.stl",
                tolerance=0.05,
                angular_tolerance=0.1,
            ):
                raise RuntimeError(f"STL export failed: {item.name}")
    printable_case_path = args.output / "locus-case-printable.step"
    export_step(model.printable_case(), printable_case_path)
    printable_case = import_step(printable_case_path)
    if (
        len(printable_case.solids()) != 2
        or abs(printable_case.bounding_box().min.Z) > 1e-5
    ):
        raise RuntimeError(
            "Combined printable STEP must contain two solids resting on Z=0"
        )
    assembly = model.assembly()
    export_step(assembly, args.output / "locus.step")
    if not export_gltf(
        assembly,
        args.output / "locus.glb",
        binary=True,
        linear_deflection=0.15,
        angular_deflection=0.15,
    ):
        raise RuntimeError("glTF export failed")
    (args.output / "checks.json").write_text(json.dumps(report, indent=2) + "\n")
    if not args.no_images:
        from render import render_model

        render_model(model, args.output)
    print(f"Model and printable parts written to {args.output.resolve()}")


if __name__ == "__main__":
    main()
