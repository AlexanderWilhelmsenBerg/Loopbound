import fallenOak from "../art/locations/fallen-oak.png";

// Small field equipment drawn on the same pixel grid as the village props.
// Each variant has a different silhouette even with lighting disabled.
export function FieldDetail({ art }: { art: string }) {
  const wood = "#a37447", light = "#e2bb79", dark = "#4c3427", stone = "#736f69";
  const grain = { stroke: dark, fill: wood, strokeWidth: 2, strokeLinejoin: "round" } as const;
  switch (art) {
    case "rail": return <path d="M-22-13l35 12 9-1-5 3 4 4-45-13z" {...grain} />;
    case "spill": return <g {...grain}>
      <path d="M-20-11l11-6 6 15-10 6zM-15-12l5 13" />
      {[-1,7,16,23].map((x,i)=><circle key={x} cx={x} cy={i%2 ? -8 : 0} r="3" fill="#c25132" strokeWidth="1"/>)}
    </g>;
    // Ground patch for the orchard raid only; the underlying hedge stays intact.
    case "brokenHedge": return <g>
      <path d="M-33-36h8v-5h12v4h13v-5h22v7h10v7h8v17h-4v13h10v6h-19V5H9v5h-18V8h-23V1h-9v-14h6v-13h-4v-7z" fill="#28371d" />
      <path d="M-22-29h7v-6h23v5h11v7h9v10h-5v8h14v7H22v5H7v-3H-9v4h-18V3h-10v-5h13v-6h-6v-17h8z" fill="#856a2e" />
      <path d="M-18-14h11v-6h15v4h12v6h-6v5h9v6H7v4h-18V2h-12v-7h5z" fill="#a88642" />
      <path d="M-33-27l16 9 8 2-2 4-11-1-13-8zm61 8-8 10-11 4 1 4 13-3 10-11zM-20 5l10-6 9 2-3 4-14 4zm29-31 4-10 6-2-5 11z" fill="#c19957" stroke="#4c3f25" strokeWidth="1.6" />
      <path d="M-29-29h5v4h-5zm9 19h5v4h-5zm45-20h4v5h-4zm-1 28h5v4h-5zM-3-25h3v4h-3zm4 21h4v3H1z" fill="#c0a245" />
    </g>;
    case "brokenReed": return <path d="M0 0l1-9 -12-9 9 2 7 8-1 8Z" fill={light} stroke={dark}/>;
    case "hoof": return <path d="M-6-9Q-11 2 0 2T6-9" fill="none" stroke={dark} strokeWidth="5"/>;
    case "fallen": return <image href={fallenOak} x="-90" y="-60" width="180" height="120" className="pixel-art" />;
    case "glint": return <path d="M-13 0l10-3 3-13 3 13L13 0 3 3 0 14-3 3Z" fill="#fffde9" stroke="#e1c470"/>;
    case "reed": return <g strokeWidth="2.5" stroke="#49582f">
      <path d="M-3 0l-6-19M0 0l2-29M4 0l6-21M-7 0l-8-12M2 0l-5-15"/>
      <path d="M-9-17l-2-6M2-27v-6M10-20l2-5" stroke="#805132" strokeWidth="4" />
    </g>;
    // The clearing's wicker walls, straw and closed gate are painted into the terrain.
    // Keep only the living hare and the exact foreground-gate replacement dynamic.
    case "pen": return <g fill="#f0ddba" stroke={dark} strokeWidth="1.5">
      <path d="M-8-1v-7l5-3 3-1-2-8 3 1 3 7 3-7 2 2-2 7 2 3-2 3H3l-2 3Z"/>
      <path d="M4-8h2v2H4z" stroke="none" fill={dark}/>
    </g>;
    case "openPen": return <g>
      <path d="M-10 1v-18l3-1 11 1 6-1v18l-4 1-12-1Z" fill="#a9875d"/>
      <path d="M-9-15l8-1 9 1M-9-9l4 1m3-3 3 1m-8 7 8 1" fill="none" stroke="#bba270" strokeWidth="1.1"/>
      <path d="M9-17l8 6V4l-8-4z" {...grain}/>
      <path d="M11-14v13m3-11V1" fill="none" stroke={light} strokeWidth="1.25"/>
    </g>;
    case "beacon": return <g {...grain}>
      <path d="M-19 0v-5h4v-23h30v23h4v5Z" fill={stone}/>
      <path d="M-14-21h28m-28 7h28m-28 7h28M0-21v7M-7-14v7M7-14v7"/>
      <path d="M-12-28v-21h24v21Z" fill={light}/>
      <path d="M-17-48l17-11 17 11zM-17-26v-4h34v4Z" fill="#59534d"/>
      <path d="M-15-47h9v16h-9zM6-47h9v16H6zM0-48v18" />
      <path d="M-4-34l3-10 5 10z" fill="#ffefb4" stroke="none"/>
    </g>;
    case "bridge":
    case "pier":
    case "gate": {
      const span = art === "pier" ? 49 : 27;
      return <g {...grain}>
        {Array.from({length: 4},(_,i) => <rect key={i} x={-span} y={i*6-19} width={span*2} height="6" fill={i%2 ? wood : "#bd925c"}/>)}
        {[-span,span].map(x=><g key={x}><path d={`M${x}-15v-21h6v21zM${x} 8v-16h6V8z`}/></g>)}
        {art === "gate" && <path d="M-26-32h57v6h-57zM0-35v37M-15-22h31v18h-31z" />}
      </g>;
    }
    case "boat": return <g {...grain}>
      <path d="M0-85l14 16 3 16v39L8-2H-8l-9-12v-39l3-16Z" fill="#67462f"/>
      <path d="M0-78l10 14 2 16v33l-5 7H-7l-5-7v-33l2-16Z"/>
      <path d="M-14-58h28v6h-28zm0 33h28v6h-28zm-10-17h45v-3h10l6 4-5 4H-24z" fill={light}/>
      <path d="M-5-74l-19 8" fill="none" stroke={light}/>
    </g>;
    // Birch Relay's frames, bells and hood are terrain. Only the working
    // hardware is layered above them to avoid doubling the painted landmarks.
    case "floodBell": return <g {...grain} data-hammer="raised">
      <path d="M-2 3l-16-26 4-3L3 1zM-23-22l13-9 6 7-13 9z" fill="#73757c"/>
      <path d="M-24 3l8-14m-7 2 7-2 2 7" fill="none" stroke="#fff2c8" strokeWidth="2.5"/>
    </g>;
    case "bell": return <g {...grain} data-hammer="down">
      <path d="M-4-20h6V0h-6zM-8-4H6v8H-8z" fill="#686766"/>
    </g>;
    // Closed shutter follows the painted aperture, but leaves the roof,
    // stone sill and both uprights visible. No second frame in the open state.
    case "shut": return <g {...grain} data-hood-cover="closed">
      <path d="M-37-36H37L36-1H-37Z" fill="#59402a"/>
      <path d="M-35-33H35V-27H-35ZM-35-23H35V-17H-35ZM-35-13H35V-7H-35Z" fill="#785737" stroke="none"/>
      <path d="M-36-28H36M-36-18H36M-36-8H36" fill="none" stroke="#34291e" strokeWidth="1.3"/>
      <path d="M-29-33v31m58-31v31" opacity=".85" stroke="#92704a" fill="none" strokeWidth="4"/>
      <path d="M-8-19H8v4H-8Z" fill="#9d8863" stroke="#322820" />
    </g>;
    case "hood": return <g {...grain}>
      <path d="M-20-17H20v15H-20zM-13-5v-8H13v8" fill="#40392c" stroke={light}/>
    </g>;
    case "slab": return <g {...grain}>
      <path d="M-33-14l12-13h47l8 7v17l-9 4h-51l-7-6Z" fill="#676565"/>
      <path d="M-33-14l12-13h47l8 7-10 9h-48Z" fill="#a19d8b"/>
      <path d="M-7-26l12 4-9 4 6 6-3 9" stroke="#f6ebcc" fill="none" strokeWidth="3"/>
    </g>;
    case "scale": return <g stroke={dark} strokeWidth="3" fill="#c6a45a">
      <path d="M-11 0h22v-4H-11zM0-5v-39m-22 8h44M0-44l-5 7h10z" />
      {[-18,18].map(x=><path key={x} d={`M${x}-36l-10 20h20zl10 20-5 5h-10l-5-5`}/>)}
    </g>;
    case "kiln": return <g {...grain}>
      <path d="M-46-2l7-22 16-21 20-8 15 6 14 19 10 2L47 0Z" fill="#544c43"/>
      <path d="M-35-22l15-19 15-5 14 3M-13-27h30M-21-16H7" fill="none" stroke="#8d8070" strokeWidth="4" />
      <path d="M-9 0v-14l12-5 9 8V0Z" fill="#29251f"/>
    </g>;
    case "seal": return <g fill="none" stroke="#aaa08c">
      <ellipse rx="64" ry="45" strokeWidth="12" strokeDasharray="24 4"/>
      <ellipse rx="42" ry="28" strokeWidth="4" />
      <path d="M-8-51V-12L-22 0l14 12v39M8-51V-12L22 0 8 12v39" stroke="#292524" strokeWidth="8"/>
      <path d="M-8-51V-12L-22 0l14 12v39M8-51V-12L22 0 8 12v39" stroke="#ceb487" strokeWidth="2"/>
    </g>;
    case "rope": return <ellipse rx="8" ry="5" fill="none" stroke={light} strokeWidth="3"/>;
  }
}
