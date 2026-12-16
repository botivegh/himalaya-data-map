# /// script
# requires-python = ">=3.11"
# dependencies = ["pandas>=2.2"]
# ///
"""Build assets/data/peaks.json, the only data file the web app loads.

    uv run scripts/build_data.py

Sources
- data_raw/himalayas_raw.zip: Himalayan Database export from 2021. It supplies
  peaks, first ascents, coordinates and routes.
- TidyTuesday 2020-09-22 members.csv: the same database, up to spring 2019. The
  members.csv in the zip was cut at 65,535 rows (an old spreadsheet limit) and
  lost almost everything after 2015, so it is not used.
- scripts/coord_overrides.csv: coordinates added or corrected from the OSM and
  PeakVisor extracts in the zip.
"""

from __future__ import annotations

import io
import json
import urllib.request
import zipfile
from pathlib import Path
from typing import Any

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW_ZIP = ROOT / "data_raw" / "himalayas_raw.zip"
CACHE = ROOT / ".cache" / "members.csv"
OVERRIDES = ROOT / "scripts" / "coord_overrides.csv"
PHOTOS = ROOT / "assets" / "images" / "peakimg"
OUT = ROOT / "assets" / "data" / "peaks.json"

MEMBERS_URL = (
    "https://raw.githubusercontent.com/rfordatascience/tidytuesday/"
    "main/data/2020/2020-09-22/members.csv"
)
SEASONS = ["Spring", "Summer", "Autumn", "Winter"]
AGE_BINS = list(range(10, 85, 5))  # 10-14, 15-19, ... 75-79
TOP_NATIONS = 6


def read_raw(name: str) -> pd.DataFrame:
    with zipfile.ZipFile(RAW_ZIP) as archive:
        data = archive.read(f"RawData/{name}")
    return pd.read_csv(io.BytesIO(data), low_memory=False)


def read_members() -> pd.DataFrame:
    if not CACHE.exists():
        CACHE.parent.mkdir(exist_ok=True)
        urllib.request.urlretrieve(MEMBERS_URL, CACHE)
    return pd.read_csv(CACHE, low_memory=False)


def text(value: Any) -> str | None:
    if pd.isna(value):
        return None
    return " ".join(str(value).replace("\xa0", " ").split()) or None


def fix_about(peaks: pd.DataFrame) -> pd.Series:
    """The Makalu article was pasted over three rows. Join it again."""
    about = peaks.set_index("peakid").about.dropna()
    paragraphs = {
        pid: [p for p in map(text, str(body).split("\n")) if p]
        for pid, body in about.items()
    }
    paragraphs["MAKA"] += paragraphs.pop("KANS") + paragraphs.pop("KANC")
    # expeditions.csv (MAKA54101) names the real leader.
    paragraphs["MAKA"] = [
        p.replace("Riley Keegan", "William Siri") for p in paragraphs["MAKA"]
    ]
    return pd.Series(paragraphs)


def locate(peaks: pd.DataFrame) -> pd.DataFrame:
    fixes = pd.read_csv(OVERRIDES).set_index("peakid")
    peaks = peaks.set_index("peakid")
    peaks.loc[fixes.index, ["lat", "lng"]] = fixes[["lat", "lng"]]
    return peaks.dropna(subset=["lat", "lng"]).reset_index()


def summarise(group: pd.DataFrame) -> dict[str, Any]:
    by_year = group.groupby("year").agg(
        climbers=("success", "size"), summits=("success", "sum"), deaths=("died", "sum")
    )
    ages = pd.cut(group.age, bins=[*AGE_BINS, 85], right=False, labels=AGE_BINS)
    # Dual citizens ("UK/USA") count once for each country.
    nations = group.citizenship.dropna().str.split("/").explode().value_counts()
    seasons = group.season.value_counts()
    return {
        "climbers": len(group),
        "summits": int(group.success.sum()),
        "deaths": int(group.died.sum()),
        "oxygen": int(group.oxygen_used.sum()),
        "women": int((group.sex == "F").sum()),
        "hired": int(group.hired.sum()),
        "years": [[int(y), *map(int, row)] for y, *row in by_year.itertuples()],
        "ages": ages.value_counts().reindex(AGE_BINS).astype(int).tolist(),
        "seasons": [int(seasons.get(s, 0)) for s in SEASONS],
        "causes": [
            [cause, int(n)] for cause, n in group.death_cause.value_counts().items()
        ],
        "nations": [[n, int(c)] for n, c in nations.head(TOP_NATIONS).items()],
        "nationCount": int(nations.size),
    }


def first_ascent(peak: Any, stats: dict[str, Any] | None) -> dict[str, Any] | None:
    if pd.notna(peak.pyear):
        # "May-14" is month-day in the export.
        month, _, day = (text(peak.psmtdate) or "").partition("-")
        return {
            "year": int(peak.pyear),
            "date": f"{int(day)} {month}" if day.isdigit() else None,
            "country": text(peak.pcountry),
            "climbers": text(peak.psummiters),
        }
    # Two peaks have recorded summits but no official first ascent.
    summit_years = [y for y, _, summits, _ in (stats or {}).get("years", []) if summits]
    if summit_years:
        return {"year": summit_years[0], "date": None, "country": None, "climbers": None}
    return None


def build() -> dict[str, Any]:
    raw_peaks = read_raw("peaksall.csv")
    expeditions = read_raw("expeditions.csv")
    members = read_members()

    about = fix_about(raw_peaks)
    peaks = locate(raw_peaks)
    stats = {pid: summarise(group) for pid, group in members.groupby("peak_id")}
    routes = (
        expeditions.dropna(subset=["route1"])
        .groupby("peakid")
        .route1.agg(lambda r: r.value_counts().index[0])
    )
    photos = {path.stem for path in PHOTOS.glob("*.jpg")}

    records = []
    for peak in peaks.sort_values("heightm", ascending=False).itertuples():
        pid = peak.peakid
        peak_stats = stats.get(pid)
        records.append(
            {
                "id": pid,
                "name": text(peak.pkname),
                "altName": text(peak.pkname2),
                "range": text(peak.location),
                "height": int(peak.heightm),
                "lng": round(float(peak.lng), 5),
                "lat": round(float(peak.lat), 5),
                "photo": pid in photos,
                "open": str(peak.open) == "True",
                "firstAscent": first_ascent(peak, peak_stats),
                "note": text(peak.psmtnote),
                "route": text(routes.get(pid)),
                "about": about.get(pid),
                "stats": peak_stats,
            }
        )
    return {
        "meta": {
            "firstYear": int(members.year.min()),
            "lastYear": int(members.year.max()),
            "ageBins": AGE_BINS,
            "seasons": SEASONS,
            "unmapped": len(raw_peaks) - len(records),
        },
        "peaks": records,
    }


if __name__ == "__main__":
    data = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    total = {
        key: sum(p["stats"][key] for p in data["peaks"] if p["stats"])
        for key in ("climbers", "summits", "deaths")
    }
    print(f"{len(data['peaks'])} peaks, {total}, {OUT.stat().st_size / 1024:.0f} KB")
