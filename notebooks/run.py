"""Run the same cells as Kaggle without Jupyter. Supply PAWPICK_CSV and PAWPICK_OUTPUT."""

import json
import os
from pathlib import Path

if __name__ == "__main__":
    if not os.getenv("PAWPICK_CSV") or not os.getenv("PAWPICK_OUTPUT"):
        raise SystemExit("Set PAWPICK_CSV and PAWPICK_OUTPUT first.")
    source = Path(__file__).with_name("pawpick.ipynb")
    for cell in json.loads(source.read_text())["cells"]:
        if cell["cell_type"] == "code":
            exec(compile("".join(cell["source"]), cell["id"], "exec"))
