import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Activity, Box, Gauge, Upload, RotateCcw, Pause, Play, Wind, Info, Github } from "lucide-react";
import FlowScene from "./FlowScene";
import { loadModel, fitObject, makeDemoCar } from "./modelLoader";
import { dragForce, dragPower, projectedArea } from "./physics";

export type FlowMode = "streamlines" | "velocity" | "wireframe";

export default function App() {
  const [model, setModel] = useState<THREE.Object3D | null>(null);
  const [modelName, setModelName] = useState("Demo sports car");
  const [dimensions, setDimensions] = useState({ length: 4.2, width: 1.8, height: 1.2 });
  const [speed, setSpeed] = useState(30);
  const [yaw, setYaw] = useState(0);
  const [cd, setCd] = useState(0.30);
  const [particles, setParticles] = useState(2600);
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<FlowMode>("streamlines");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const car = makeDemoCar();
    setModel(car);
    return () => {
      car.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((material) => material.dispose());
        }
      });
    };
  }, []);

  const area = useMemo(
    () => projectedArea(dimensions.length, dimensions.width, dimensions.height, yaw),
    [dimensions, yaw]
  );
  const force = dragForce(cd, 1.225, speed, area);
  const power = dragPower(force, speed);

  async function importFile(file?: File) {
    if (!file) return;
    setError("");
    try {
      const object = await loadModel(file);
      const dims = fitObject(object);
      setModel(object);
      setDimensions(dims);
      setModelName(file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not import that model.");
    }
  }

  function reset() {
    setSpeed(30);
    setYaw(0);
    setCd(0.3);
    setParticles(2600);
    setPaused(false);
    setMode("streamlines");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Wind size={21} /></div>
          <div><strong>FLOWLAB</strong><span>3D WIND TUNNEL</span></div>
        </div>
        <div className="top-meta"><span className="live-dot" /> LIVE SIMULATION <span className="top-divider" /> EDUCATIONAL CFD SANDBOX</div>
        <a className="github-link" href="https://github.com" target="_blank" rel="noreferrer"><Github size={16} /> SOURCE</a>
      </header>

      <section className="workspace">
        <aside className="sidebar">
          <div className="section-head"><span>01 / MODEL</span><Box size={16} /></div>
          <div className="model-card">
            <div className="model-thumb"><Box size={30} /></div>
            <div className="model-info"><strong>{modelName}</strong><span>3D geometry · centered</span></div>
          </div>
          <button className="upload-button" onClick={() => fileRef.current?.click()}><Upload size={16} /> IMPORT 3D MODEL</button>
          <input ref={fileRef} type="file" accept=".glb,.gltf,.obj,.stl" hidden onChange={(e) => importFile(e.target.files?.[0])} />
          <div className="format-note">SUPPORTED: GLB · GLTF · OBJ · STL</div>
          <div className="dimension-grid">
            <div><span>LENGTH</span><strong>{dimensions.length.toFixed(2)} <small>m*</small></strong></div>
            <div><span>WIDTH</span><strong>{dimensions.width.toFixed(2)} <small>m*</small></strong></div>
            <div><span>HEIGHT</span><strong>{dimensions.height.toFixed(2)} <small>m*</small></strong></div>
          </div>

          <div className="section-head section-gap"><span>02 / WIND CONDITIONS</span><Wind size={16} /></div>
          <div className="control-block">
            <div className="control-label"><label>WIND SPEED</label><strong>{speed} <small>m/s</small></strong></div>
            <input type="range" min="5" max="90" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
            <div className="range-ends"><span>5 m/s</span><span>90 m/s</span></div>
          </div>
          <div className="control-block">
            <div className="control-label"><label>YAW ANGLE</label><strong>{yaw}°</strong></div>
            <input type="range" min="-25" max="25" value={yaw} onChange={(e) => setYaw(Number(e.target.value))} />
            <div className="range-ends"><span>-25°</span><span>+25°</span></div>
          </div>
          <div className="control-block">
            <div className="control-label"><label>PARTICLE COUNT</label><strong>{particles.toLocaleString()}</strong></div>
            <input type="range" min="400" max="6500" step="100" value={particles} onChange={(e) => setParticles(Number(e.target.value))} />
          </div>

          <div className="section-head section-gap"><span>03 / VISUALIZATION</span><Activity size={16} /></div>
          <div className="mode-tabs">
            <button className={mode === "streamlines" ? "active" : ""} onClick={() => setMode("streamlines")}>FLOW</button>
            <button className={mode === "velocity" ? "active" : ""} onClick={() => setMode("velocity")}>VELOCITY</button>
            <button className={mode === "wireframe" ? "active" : ""} onClick={() => setMode("wireframe")}>WIREFRAME</button>
          </div>
          <button className="reset-button" onClick={reset}><RotateCcw size={14} /> RESET PARAMETERS</button>
          {error && <div className="error-message">{error}</div>}
          <p className="sidebar-footnote">* Imported model dimensions are normalized to fit the tunnel. Use the displayed dimensions as scene-scale estimates, not source CAD units.</p>
        </aside>

        <section className="viewport-panel" onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); importFile(e.dataTransfer.files?.[0]); }}>
          <div className="viewport-toolbar">
            <div><span className="eyebrow">TEST SECTION / 001</span><strong>FLOW VISUALIZATION</strong></div>
            <div className="view-actions">
              <span className="axis-indicator"><i /> X+ FLOW</span>
              <button onClick={() => setPaused(!paused)}>{paused ? <Play size={14} /> : <Pause size={14} />}{paused ? " RESUME" : " PAUSE"}</button>
            </div>
          </div>
          <div className="viewport">
            <FlowScene model={model} speed={speed} yaw={yaw} particleCount={particles} paused={paused} mode={mode} />
            {dragging && <div className="drop-overlay"><Upload size={34} /><strong>DROP YOUR 3D MODEL</strong><span>GLB · GLTF · OBJ · STL</span></div>}
            <div className="viewport-legend"><span><i className="legend-cyan" /> LOW DISTURBANCE</span><span><i className="legend-orange" /> HIGH DISTURBANCE</span></div>
            <div className="viewport-hint">DRAG TO ORBIT · SCROLL TO ZOOM</div>
          </div>
          <div className="viewport-bottom">
            <div><span>FLOW DIRECTION</span><strong>→ POSITIVE X</strong></div>
            <div><span>AMBIENT DENSITY</span><strong>1.225 kg/m³</strong></div>
            <div><span>SIMULATION STATE</span><strong className="state-live">{paused ? "PAUSED" : "RUNNING"}</strong></div>
          </div>
        </section>

        <aside className="results-panel">
          <div className="section-head"><span>04 / AERO ESTIMATES</span><Gauge size={16} /></div>
          <div className="result-primary">
            <span>ESTIMATED DRAG FORCE</span>
            <strong>{force.toFixed(1)} <small>N</small></strong>
            <div className="result-bar"><i style={{ width: `${Math.min(100, force / 900 * 100)}%` }} /></div>
            <small className="result-caption">Based on entered Cd and frontal area</small>
          </div>
          <div className="metric-row"><span>DYNAMIC PRESSURE</span><strong>{(0.5 * 1.225 * speed * speed).toFixed(1)} <small>Pa</small></strong></div>
          <div className="metric-row"><span>FRONTAL AREA</span><strong>{area.toFixed(3)} <small>m²</small></strong></div>
          <div className="metric-row"><span>DRAG COEFFICIENT</span><strong>{cd.toFixed(2)}</strong></div>
          <div className="metric-row"><span>DRAG POWER</span><strong>{(power / 1000).toFixed(2)} <small>kW</small></strong></div>
          <div className="section-head section-gap"><span>05 / MODEL ASSUMPTIONS</span><Info size={16} /></div>
          <div className="control-block">
            <div className="control-label"><label>DRAG COEFFICIENT (Cd)</label><strong>{cd.toFixed(2)}</strong></div>
            <input type="range" min="0.05" max="1.2" step="0.01" value={cd} onChange={(e) => setCd(Number(e.target.value))} />
            <div className="range-ends"><span>0.05</span><span>1.20</span></div>
          </div>
          <div className="assumption-box">
            <strong>MODEL LIMITATION</strong>
            <p>This is an educational flow visualization, not validated CFD. It does not solve the Navier–Stokes equations or accurately predict turbulence, separation, or real-world drag.</p>
          </div>
          <div className="formula">F<sub>d</sub> = ½ ρ V² C<sub>d</sub> A</div>
        </aside>
      </section>
      <footer className="footer"><span>FLOWLAB / EXPERIMENTAL AERODYNAMICS</span><span>BUILD 1.0.0 · CLIENT-SIDE SIMULATION</span></footer>
    </main>
  );
}
