import type { MapImage, TiledMap } from "./tiledMap";

function TileImage({ image }: { image: MapImage }) {
  const { url, width, height, x, y, crop, landmark, rotation } = image;
  if (crop) {
    return (
      <svg x={x} y={y} width={width} height={height} viewBox={`${crop.x} ${crop.y} ${width} ${height}`} overflow="hidden">
        <image href={url} width={crop.width} height={crop.height} className="pixel-art" />
      </svg>
    );
  }
  return <image href={url} x={x} y={y} width={width} height={height} className="pixel-art"
    transform={rotation ? `rotate(${rotation} ${x} ${y})` : undefined} data-map-art={landmark} />;
}

export function TiledMapArt({ map, discoveries, hiddenLandmarks }: {
  map: TiledMap;
  discoveries: ReadonlyMap<string, string>;
  hiddenLandmarks?: ReadonlySet<string>;
}) {
  const layers = map.layers.map((layer) => {
    if (layer.poi && !discoveries.has(layer.poi)) return null;
    return (
      <g key={layer.name} data-map-layer={layer.name} opacity={layer.opacity}
        transform={layer.x || layer.y ? `translate(${layer.x} ${layer.y})` : undefined}>
        {layer.images.filter(({ poi, landmark }) =>
          (!poi || discoveries.has(poi)) && (!landmark || !hiddenLandmarks?.has(landmark)))
          .map((image) => <TileImage key={image.key} image={image} />)}
      </g>
    );
  });
  return (
    <>
      {layers}
      {map.effects.filter(({ poi }) => !poi || discoveries.has(poi)).map(({ id, x, y, effect }) => (
        <g key={id} transform={`translate(${x} ${y})`}>
          {effect === "smoke"
            ? <path className="map-smoke" d="M0 0h9v-4h8v-5h-3v-5h8v-6h-10v5h-6v7h-6z" fill="#d6c7ae" />
            : <path className="map-water-glint" d="M0 0h10v2H0zm17-4h9v2h-9z" fill="#c2e1c3" />}
        </g>
      ))}
    </>
  );
}
