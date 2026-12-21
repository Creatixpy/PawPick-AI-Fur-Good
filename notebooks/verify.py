"""Execute every cell in a clean kernel and compare the deployed model artifacts.

Install verification.txt and pass the directory containing the authorized
starter. Outputs and CSV rows are never printed or copied into the project.
"""

import argparse
import json
import os
import tempfile
from pathlib import Path

import nbformat
import numpy as np
import onnxruntime as ort
from nbclient import NotebookClient

ROOT = Path(__file__).resolve().parents[1]
PUBLISHED = ROOT / "public" / "models"


def compare(actual, deployed):
    if isinstance(deployed, dict):
        assert actual.keys() == deployed.keys()
        for key in deployed:
            compare(actual[key], deployed[key])
    elif isinstance(deployed, list):
        assert len(actual) == len(deployed)
        for item, reference in zip(actual, deployed):
            compare(item, reference)
    elif isinstance(deployed, float):
        np.testing.assert_allclose(actual, deployed, rtol=1e-7, atol=1e-7)
    else:
        assert actual == deployed


def execute(inputs, output):
    notebook = nbformat.read(ROOT / "notebooks" / "pawpick.ipynb", as_version=4)
    nbformat.validate(notebook)
    code = [cell for cell in notebook.cells if cell.cell_type == "code"]
    for cell in code:
        cell.outputs = []
        cell.execution_count = None
    os.environ.pop("PAWPICK_CSV", None)
    os.environ["PAWPICK_INPUT"] = str(inputs.resolve(strict=True))
    os.environ["PAWPICK_OUTPUT"] = str(output)
    client = NotebookClient(
        notebook,
        kernel_name="python3",
        timeout=180,
        record_timing=False,
        resources={"metadata": {"path": str(output)}},
    )
    client.execute()
    nbformat.validate(notebook)
    assert [cell.execution_count for cell in code] == list(range(1, len(code) + 1))
    print(f"PASS: all {len(code)} cells executed in sequence")
    for file in ("model.json", "report.json", "plans.json", "decision-study.json"):
        actual = json.loads((output / file).read_text())
        parent = ROOT / "docs" if file == "decision-study.json" else PUBLISHED
        deployed = json.loads((parent / file).read_text())
        compare(actual, deployed)
        parity = (
            "exact bytes"
            if (output / file).read_bytes() == (parent / file).read_bytes()
            else "numerical tolerance"
        )
        print("PASS:", file, parity)
    for plot in ("diagnostics.png", "policy.png"):
        assert (output / plot).stat().st_size > 10000
    # The input is a vector of binary flags. Every legal combination fits
    # in 4,096 rows, so we can compare both graphs on the entire domain.
    tags = ((np.arange(4096)[:, None] >> np.arange(12)) & 1).astype(np.float32)

    def infer(directory):
        session = ort.InferenceSession(
            str(directory / "cover.onnx"), providers=["CPUExecutionProvider"]
        )
        return session.run(None, {"photos": tags})[0].ravel()

    values = infer(output)
    np.testing.assert_allclose(values, infer(PUBLISHED), rtol=0, atol=1e-4)
    model = json.loads((PUBLISHED / "model.json").read_text())
    reference = tags @ np.asarray(model["weights"]) + model["bias"]
    np.testing.assert_allclose(values, reference, rtol=0, atol=1e-4)
    print(
        "PASS: both ONNX graphs and published coefficients agree on all 4,096 binary compositions"
    )
    print(
        "Maximum absolute graph vs JSON difference",
        float(np.abs(values - reference).max()),
    )
    print(
        "Graph byte equality",
        (output / "cover.onnx").read_bytes() == (PUBLISHED / "cover.onnx").read_bytes(),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input_directory", type=Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="pawpick-") as directory:
        execute(args.input_directory, Path(directory))
