interface Props {
  layout: number[][];
  posiciones: number[];
  columnas: number;
}

/** Diagrama compacto del rack con las posiciones de un vino resaltadas. */
export default function MiniRack({ layout, posiciones, columnas }: Props) {
  return (
    <div class="flex flex-col gap-[3px]" aria-hidden="true">
      {layout.map((row, r) => (
        <div key={r} class="flex justify-center gap-[3px]">
          {row.map((pos) => (
            <span
              key={pos}
              class={`aspect-square rounded-[2px] ${
                posiciones.includes(pos) ? 'bg-wine-600 ring-1 ring-wine-700' : 'bg-cream-300'
              }`}
              style={{ flex: `0 0 calc((100% - ${columnas - 1} * 3px) / ${columnas})` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
