import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const STORAGE_KEY = "archiveMadnessTitles";

const FIELDS = {
  top: [
    { label: "Size tag", id: "size" },
    { label: "Length", id: "length" },
    { label: "Width", id: "width" },
    { label: "Sleeve", id: "sleeve" },
  ],
  bottom: [
    { label: "Size tag", id: "size" },
    { label: "Waist", id: "waist" },
    { label: "Inseam", id: "inseam" },
    { label: "Outseam", id: "outseam" },
  ],
  footwear: [
    { label: "Size", id: "size" },
    { label: "Insole", id: "insole" },
  ],
};

function titleCaseLikeYourCode(input) {
  return input
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function parseTitlesCsv(csvText) {
  let titles = String(csvText || "")
    .split(/\r?\n/)
    .map((line) => line.split(",")[0].trim())
    .filter(Boolean);

  if (titles[0]?.toLowerCase() === "title") titles.shift();

  const unique = Array.from(new Set(titles));
  unique.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  return unique;
}

export default function App() {
  const fileInputRef = useRef(null);

  // inputs
  const [allTitles, setAllTitles] = useState([]);
  const [titleSearch, setTitleSearch] = useState("");
  const [titleSelect, setTitleSelect] = useState("custom");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("top");
  const [condition, setCondition] = useState("-");
  const [customCondition, setCustomCondition] = useState("");

  const [measures, setMeasures] = useState({}); // { size: "M", length:"..." ... }

  // UI status
  const [fileStatus, setFileStatus] = useState("");
  const [titleStatus, setTitleStatus] = useState("");
  const [descStatus, setDescStatus] = useState("");

  // output
  const [outputTitle, setOutputTitle] = useState("");
  const [outputDescription, setOutputDescription] = useState("");
  const [showTitle, setShowTitle] = useState(false);
  const [showDesc, setShowDesc] = useState(false);

  const visibleTitles = useMemo(() => {
    const q = titleSearch.trim().toLowerCase();
    if (!q) return allTitles;
    return allTitles.filter((t) => t.toLowerCase().includes(q));
  }, [allTitles, titleSearch]);

  const fieldsForCat = useMemo(() => FIELDS[category], [category]);

  function hideOutput() {
    setShowTitle(false);
    setShowDesc(false);
    setTitleStatus("");
    setDescStatus("");
  }

  // reset measurement fields when category changes
  useEffect(() => {
    const next = {};
    for (const f of FIELDS[category]) next[f.id] = "";
    setMeasures(next);
    hideOutput();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  // load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setAllTitles(parseTitlesCsv(saved));
    }
  }, []);

  // apply selected title to input
  useEffect(() => {
    if (titleSelect === "custom") {
      setTitle("");
    } else {
      setTitle(titleSelect);
    }
    hideOutput();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titleSelect]);

  // condition toggle
  useEffect(() => {
    if (condition !== "Custom") setCustomCondition("");
    hideOutput();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [condition]);

  function onPickCsvClick() {
    fileInputRef.current?.click();
  }

  async function loadTitlesFromFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    localStorage.setItem(STORAGE_KEY, text);
    setAllTitles(parseTitlesCsv(text));

    setTitleSearch("");
    setTitleSelect("custom");

    setFileStatus("loaded");
    setTimeout(() => setFileStatus(""), 1500);

    // allow picking same file again
    e.target.value = "";
  }

  function clearSavedTitles() {
    localStorage.removeItem(STORAGE_KEY);
    setAllTitles([]);
    setTitleSearch("");
    setTitleSelect("custom");
    setTitle("");
    hideOutput();
  }

  function updateMeasure(id, value) {
    setMeasures((m) => ({ ...m, [id]: value }));
    hideOutput();
  }

  function generate() {
    if (!title.trim()) return;

    const formattedTitle = titleCaseLikeYourCode(title);
    setOutputTitle(formattedTitle);

    let description = "MEASUREMENTS\n\n";

    for (const f of fieldsForCat) {
      const raw = (measures[f.id] || "").trim();
      if (!raw) continue;

      let value = raw;
      const isSize = f.id === "size";
      const isInsole = f.id === "insole";

      if (isSize) {
        value = value.toUpperCase();
      } else {
        if (category === "footwear") {
          if (isInsole) value += " centimeter";
        } else {
          value += " centimeter";
        }
      }

      description += `${f.label}: ${value}\n`;
      if (isSize) description += "\n";
    }

    const flaw =
      condition === "Custom" && customCondition.trim()
        ? customCondition.trim()
        : condition;

    description += "\nFLAWS\n\n" + flaw;

    setOutputDescription(description);

    setShowTitle(true);
    setShowDesc(true);
  }

  async function copy(text, which) {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "title") {
        setTitleStatus(" copied!");
        setTimeout(() => setTitleStatus(""), 1500);
      } else {
        setDescStatus(" copied!");
        setTimeout(() => setDescStatus(""), 1500);
      }
    } catch {
      // fallback: select+copy could be added, but keep simple
      if (which === "title") setTitleStatus(" copy failed");
      else setDescStatus(" copy failed");
    }
  }

  return (
    <div className="wrap">
      <header>
        <div>
          <h1>Archive Madness</h1>
          <p className="hint">description generator</p>
        </div>
      </header>

      <div className="grid">
        {/* LEFT */}
        <div className="card">
          <div className="cardTitle">
            <h2>Inputs</h2>
            <span className="status">{fileStatus}</span>
          </div>

          <div className="row">
            <button className="btn btnGhost" type="button" onClick={onPickCsvClick}>
              choose .csv
            </button>
            <button className="btn" type="button" onClick={clearSavedTitles}>
              clear saved titles
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={loadTitlesFromFile}
              style={{ display: "none" }}
            />
          </div>

          <div className="divider" />

          <div className="twoCol">
            <div>
              <label className="small">Search title</label>
              <input
                value={titleSearch}
                onChange={(e) => {
                  setTitleSearch(e.target.value);
                  hideOutput();
                }}
                type="text"
                placeholder="search..."
              />
            </div>

            <div>
              <label className="small">Title select</label>
              <select
                value={titleSelect}
                onChange={(e) => setTitleSelect(e.target.value)}
              >
                <option value="custom">custom</option>
                {visibleTitles.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="small">Custom title</label>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              hideOutput();
            }}
            type="text"
            placeholder="type title..."
          />

          <div className="twoCol">
            <div>
              <label className="small">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="top">TOP</option>
                <option value="bottom">BOTTOM</option>
                <option value="footwear">FOOTWEAR</option>
              </select>
            </div>

            <div>
              <label className="small">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option value="-">-</option>
                <option value="some overall wear">some overall wear</option>
                <option value="some distressing and stains">
                  some distressing and stains
                </option>
                <option value="Custom">custom</option>
              </select>
            </div>
          </div>

          {condition === "Custom" && (
            <div style={{ marginTop: 10 }}>
              <label className="small">Custom condition</label>
              <input
                value={customCondition}
                onChange={(e) => {
                  setCustomCondition(e.target.value);
                  hideOutput();
                }}
                type="text"
                placeholder="condition..."
              />
            </div>
          )}

          <div className="measurements">
            <div className="cardTitle" style={{ marginBottom: 6 }}>
              <h2>Measurements</h2>
            </div>

            {fieldsForCat.map((f) => (
              <div className="measureRow" key={f.id}>
                <label className="small" style={{ margin: 0 }}>
                  {f.label}
                </label>
                <input
                  value={measures[f.id] || ""}
                  onChange={(e) => updateMeasure(f.id, e.target.value)}
                  type="text"
                />
              </div>
            ))}
          </div>

          <div className="divider" />

          <button className="btn btnPrimary" type="button" onClick={generate}>
            GENERATE
          </button>
        </div>

        {/* RIGHT */}
        <div className="card">
          <div className="cardTitle">
            <h2>Output</h2>
            <span className="hint">Copy title &amp; description</span>
          </div>

          {showTitle && (
            <div>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 className="sectionLabel">Title</h2>
                <div className="row">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => copy(outputTitle, "title")}
                  >
                    copy title
                  </button>
                  <span className="status">{titleStatus}</span>
                </div>
              </div>
              <div className="divider" />
              <div className="outputBox">{outputTitle}</div>
            </div>
          )}

          <div className="divider" />

          {showDesc && (
            <div>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 className="sectionLabel">Description</h2>
                <div className="row">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => copy(outputDescription, "desc")}
                  >
                    copy desc
                  </button>
                  <span className="status">{descStatus}</span>
                </div>
              </div>
              <div className="divider" />
              <div className="outputBox">{outputDescription}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}