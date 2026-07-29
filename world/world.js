// ============================================================
//  World Map — React App (transpiled by Babel at runtime)
// ============================================================

const { useState, useEffect, useRef, useCallback, useMemo } = React;

// ── Custom hook: fetch country data ─────────────────────────
function useCountry(code) {
    const [data, setData]       = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError]     = useState(null);

    useEffect(() => {
        if (!code) return;

        setData(null);
        setError(null);
        setLoading(true);

        const controller = new AbortController();

        fetch(
            `https://api.restcountries.com/countries/v5/code?q=${code}`,
            {
                signal: controller.signal,
                headers: { 'Authorization': 'Bearer rc_live_4df8b54ffea14d82abef656b1f41a83f' }
            }
        )
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(json => {
                const objects = json?.data?.objects;
                if (!objects || objects.length === 0) throw new Error('Country not found');

                // Try exact alpha-2 / alpha-3 match first, fallback to first result
                const match =
                    objects.find(c =>
                        c.codes?.alpha_2?.toUpperCase() === code.toUpperCase() ||
                        c.codes?.alpha_3?.toUpperCase() === code.toUpperCase()
                    ) || objects[0];

                setData(match);
                setLoading(false);
            })
            .catch(err => {
                if (err.name === 'AbortError') return; // modal closed mid-fetch
                setError(err.message || 'Unknown error');
                setLoading(false);
            });

        return () => controller.abort();
    }, [code]);

    return { data, loading, error };
}

// ── Custom hook: fetch boundary data from our own backend ────
function useBoundaries(iso3) {
    const [data, setData]       = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError]     = useState(null);

    useEffect(() => {
        if (!iso3) return;

        setData(null);
        setError(null);
        setLoading(true);

        const controller = new AbortController();

        fetch(`http://localhost:8080/api/boundaries/${iso3}`, { signal: controller.signal })
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(json => {
                setData(json);
                setLoading(false);
            })
            .catch(err => {
                if (err.name === 'AbortError') return; // modal closed mid-fetch
                setError(err.message || 'Unknown error');
                setLoading(false);
            });

        return () => controller.abort();
    }, [iso3]);

    return { data, loading, error };
}

// ── CountryModal component ───────────────────────────────────
function CountryModal({ code, onClose }) {
    const { data, loading, error } = useCountry(code);

    // jsVectorMap gives alpha-2; our backend is keyed by alpha-3
    const iso3 = code ? ISO2_TO_ISO3[code.toUpperCase()] : null;
    const { data: boundaryData, loading: bLoading, error: bError } = useBoundaries(iso3);

    // Boundary level currently shown in the drill-down map (null = closed)
    const [drilldown, setDrilldown] = useState(null);

    // Close on Escape key (unless the drill-down map handles it first)
    useEffect(() => {
        const handler = e => { if (e.key === 'Escape' && !drilldown) onClose(); };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [onClose, drilldown]);

    // Close when clicking the dark backdrop
    const handleOverlayClick = useCallback(e => {
        if (e.target === e.currentTarget) onClose();
    }, [onClose]);

    const name       = data?.names?.common   || data?.name?.common || code;
    const region     = data?.region          || '';
    const capital    = data?.capitals?.[0]?.name || data?.capital?.[0] || 'N/A';
    const population = data?.population != null
        ? data.population.toLocaleString()
        : 'N/A';
    const currency   = data?.currencies?.length > 0
        ? `${data.currencies[0].name} (${data.currencies[0].symbol || '—'})`
        : 'N/A';
    const language   = data?.languages?.length > 0
        ? data.languages.map(l => l.name).join(', ')
        : 'N/A';
    const flagUrl    = data?.flag?.url_png || data?.flags?.png || '';

    // Boundary data from our backend (all administrative levels)
    const boundaries = boundaryData?.data || [];
    const adm0       = boundaries.find(b => b.boundaryType === 'ADM0');

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="modal-card">
                <button className="modal-close-btn" onClick={onClose} aria-label="Close">✕</button>

                {loading && (
                    <div className="modal-loading">
                        <div className="spinner"></div>
                        <p>Loading country data…</p>
                    </div>
                )}

                {error && (
                    <div className="modal-error">
                        <span className="error-icon">🌐</span>
                        <p>Could not load data for <strong>{code}</strong>.</p>
                        <p style={{ fontSize: '0.8rem', color: '#64748b' }}>{error}</p>
                    </div>
                )}

                {data && !loading && (
                    <>
                        {flagUrl && (
                            <div className="modal-flag-wrap">
                                <img src={flagUrl} alt={`Flag of ${name}`} id="country-flag" />
                            </div>
                        )}
                        <div className="modal-body">
                            <h2 className="modal-country-name" id="country-name">{name}</h2>
                            {region && <p className="modal-region">{region}</p>}

                            <div className="modal-info">
                                <div className="modal-info-row">
                                    <span className="info-icon">🏛️</span>
                                    <div>
                                        <div className="info-label">Capital</div>
                                        <div className="info-value" id="capital">{capital}</div>
                                    </div>
                                </div>
                                <div className="modal-info-row">
                                    <span className="info-icon">👥</span>
                                    <div>
                                        <div className="info-label">Population</div>
                                        <div className="info-value" id="population">{population}</div>
                                    </div>
                                </div>
                                <div className="modal-info-row">
                                    <span className="info-icon">💰</span>
                                    <div>
                                        <div className="info-label">Currency</div>
                                        <div className="info-value" id="currency">{currency}</div>
                                    </div>
                                </div>
                                <div className="modal-info-row">
                                    <span className="info-icon">🗣️</span>
                                    <div>
                                        <div className="info-label">Language</div>
                                        <div className="info-value">{language}</div>
                                    </div>
                                </div>
                                <div className="modal-info-row">
                                    <span className="info-icon">⚙️</span>
                                    <div>
                                        <div className="info-label">API</div>
                                        <div className="info-value">https://restcountries.com/v3.1/{iso3}</div>
                                    </div>
                                </div>
                            </div>

                            {/* ── Boundary data from our own backend ── */}
                            {iso3 && (
                                <div className="modal-boundaries">
                                    <h3 className="boundaries-title">Boundary data</h3>

                                    {bLoading && <p className="boundaries-note">Loading boundary data…</p>}
                                    {bError && <p className="boundaries-note">Boundary data unavailable.</p>}

                                    {boundaries.length > 0 && (
                                        <>
                                            {adm0 && (
                                                <div className="boundary-facts">
                                                    {adm0.continent && <span className="boundary-fact">🌍 {adm0.continent}</span>}
                                                    {adm0.incomeGroup && <span className="boundary-fact">📊 {adm0.incomeGroup}</span>}
                                                    {adm0.meanAreaSqKm > 0 && (
                                                        <span className="boundary-fact">📐 {Math.round(adm0.meanAreaSqKm).toLocaleString()} km²</span>
                                                    )}
                                                </div>
                                            )}
                                            <ul className="boundary-levels">
                                                {boundaries.map(b => (
                                                    <li key={b.boundaryId} className="boundary-level-row">
                                                        <span className="level-badge">{b.boundaryType}</span>
                                                        <span className="level-name">
                                                            {b.boundaryCanonical && b.boundaryCanonical !== 'Unknown' ? b.boundaryCanonical : b.boundaryName}
                                                            {b.admUnitCount > 1 && (
                                                                <span className="level-units"> · {b.admUnitCount.toLocaleString()} units</span>
                                                            )}
                                                        </span>
                                                        {(b.geoJsonUrl || b.simplifiedGeoJsonUrl) && (
                                                            <button className="level-map-btn" onClick={() => setDrilldown(b)}>
                                                                View map
                                                            </button>
                                                        )}
                                                        <a className="level-link" href={b.geoJsonUrl} target="_blank" rel="noreferrer">GeoJSON ↗</a>
                                                    </li>
                                                ))}
                                            </ul>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        {drilldown && (
                            <DrilldownOverlay
                                iso3={iso3}
                                boundary={drilldown}
                                countryName={name}
                                onClose={() => setDrilldown(null)}
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

// ── GeoJSON cache: avoids re-downloading the same level ──────
const geoJsonCache = new Map();

// ── DrilldownOverlay: full-screen map of one boundary level ──
function DrilldownOverlay({ iso3, boundary, countryName, onClose }) {
    const [geojson, setGeojson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState(null);
    const [hovered, setHovered] = useState(null); // { key, name, x, y }
    const tooltipRef = useRef(null);

    const level  = boundary.boundaryType;
    const apiUrl = `http://localhost:8080/api/boundaries/${iso3}/${level}/geojson`;

    // Close on Escape key
    useEffect(() => {
        const handler = e => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [onClose]);

    // Fetch (or reuse cached) GeoJSON through our backend proxy
    useEffect(() => {
        if (geoJsonCache.has(apiUrl)) {
            setGeojson(geoJsonCache.get(apiUrl));
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setLoading(true);
        setError(null);

        fetch(apiUrl, { signal: controller.signal })
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(json => {
                geoJsonCache.set(apiUrl, json);
                setGeojson(json);
                setLoading(false);
            })
            .catch(err => {
                if (err.name === 'AbortError') return;
                setError(err.message || 'Unknown error');
                setLoading(false);
            });

        return () => controller.abort();
    }, [apiUrl]);

    // Project GeoJSON → SVG path strings (d3 handles projection math)
    const SVG_W = 960, SVG_H = 600;
    const units = useMemo(() => {
        if (!geojson || typeof d3 === 'undefined') return [];
        const features = geojson.features || [];
        const path = d3.geoPath(d3.geoMercator().fitSize([SVG_W, SVG_H], geojson));
        return features.map((f, i) => ({
            key:  f.properties?.shapeID || i,
            d:    path(f),
            name: f.properties?.shapeName || 'Unknown',
        }));
    }, [geojson]);

    const handleOverlayClick = e => { if (e.target === e.currentTarget) onClose(); };

    // Tooltip follows the cursor without re-rendering on every mousemove
    const handleSvgMouseMove = e => {
        const t = tooltipRef.current;
        if (t) {
            t.style.left = e.clientX + 14 + 'px';
            t.style.top  = e.clientY + 14 + 'px';
        }
    };

    const canonical = boundary.boundaryCanonical && boundary.boundaryCanonical !== 'Unknown'
        ? boundary.boundaryCanonical
        : boundary.boundaryName;

    return (
        <div className="drilldown-overlay" onClick={handleOverlayClick}>
            <div className="drilldown-card">
                <button className="modal-close-btn" onClick={onClose} aria-label="Close">✕</button>

                <div className="drilldown-header">
                    <span className="level-badge">{level}</span>
                    <div>
                        <h3 className="drilldown-title">{countryName} — {canonical}</h3>
                        {boundary.admUnitCount > 0 && (
                            <p className="drilldown-subtitle">{boundary.admUnitCount.toLocaleString()} units</p>
                        )}
                    </div>
                </div>

                <div className="drilldown-body">
                    {loading && (
                        <div className="modal-loading">
                            <div className="spinner"></div>
                            <p>Loading map data…</p>
                            {boundary.admUnitCount > 5000 && (
                                <p className="drilldown-note">
                                    Large dataset ({boundary.admUnitCount.toLocaleString()} units) — this may take a while.
                                </p>
                            )}
                        </div>
                    )}

                    {error && (
                        <div className="modal-error">
                            <span className="error-icon">🗺️</span>
                            <p>Could not load map geometry for <strong>{iso3} {level}</strong>.</p>
                            <p style={{ fontSize: '0.8rem', color: '#64748b' }}>{error}</p>
                        </div>
                    )}

                    {!loading && !error && units.length === 0 && (
                        <div className="modal-error">
                            <span className="error-icon">🗺️</span>
                            <p>No geometry available for this level.</p>
                        </div>
                    )}

                    {units.length > 0 && (
                        <svg
                            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                            className="drilldown-svg"
                            onMouseMove={handleSvgMouseMove}
                            onClick={e => { if (e.target === e.currentTarget) setHovered(null); }}
                        >
                            {units.map(u => (
                                <path
                                    key={u.key}
                                    d={u.d}
                                    className={'drilldown-unit' + (hovered?.key === u.key ? ' hovered' : '')}
                                    onMouseEnter={e => setHovered({ key: u.key, name: u.name, x: e.clientX, y: e.clientY })}
                                    onMouseLeave={() => setHovered(null)}
                                    onClick={e => setHovered({ key: u.key, name: u.name, x: e.clientX, y: e.clientY })}
                                />
                            ))}
                        </svg>
                    )}
                </div>
            </div>

            {hovered && (
                <div
                    ref={tooltipRef}
                    className="drilldown-tooltip"
                    style={{ left: hovered.x + 14, top: hovered.y + 14 }}
                >
                    {hovered.name}
                </div>
            )}
        </div>
    );
}

// ── WorldMap component ───────────────────────────────────────
function WorldMap({ onCountryClick }) {
    const mapRef      = useRef(null);
    const instanceRef = useRef(null);

    useEffect(() => {
        if (!mapRef.current || instanceRef.current) return;

        instanceRef.current = new jsVectorMap({
            selector: mapRef.current,
            map: 'world',
            backgroundColor: 'transparent',
            regionStyle: {
                initial: {
                    fill: '#002a8bff',
                    stroke: '#140363ff',
                    strokeWidth: 0.5
                },
                hover:    { fill: '#6da6ff' },
                selected: { fill: '#003366' }
            },
            selectedRegions: [],
            onRegionClick(_event, code) {
                onCountryClick(code);
            }
        });

        // jsVectorMap doesn't auto-resize — keep it fitted to the window
        const handleResize = () => instanceRef.current && instanceRef.current.updateSize();
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            instanceRef.current = null;
        };
    }, []);

    return <div id="world-map" ref={mapRef}></div>;
}

// ── Root App ─────────────────────────────────────────────────
function WorldApp() {
    const [selectedCode, setSelectedCode] = useState(null);

    const handleCountryClick = useCallback(code => setSelectedCode(code), []);
    const handleClose        = useCallback(() => setSelectedCode(null), []);

    return (
        <>
            <WorldMap onCountryClick={handleCountryClick} />
            {selectedCode && (
                <CountryModal code={selectedCode} onClose={handleClose} />
            )}
        </>
    );
}

// ── Mount ────────────────────────────────────────────────────
ReactDOM.createRoot(document.getElementById('root')).render(<WorldApp />);
