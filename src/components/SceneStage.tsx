interface StageLoaderProps {
  ready: boolean;
  label?: string;
}

export function StageLoader({ ready, label = 'Encendiendo las luces del taller' }: StageLoaderProps) {
  return (
    <div className={`stage-loader ${ready ? 'is-hidden' : ''}`} aria-hidden={ready}>
      <span className="stage-loader__flower" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <p>{label}</p>
    </div>
  );
}

export function SceneError({ message }: { message: string }) {
  return (
    <div className="scene-error" role="alert">
      <p className="eyebrow">La escena no ha echado raíces</p>
      <h2>No pudimos dibujar el taller en 3D</h2>
      <p>{message}</p>
      <button className="button button--ghost" onClick={() => window.location.reload()}>
        Reintentar
      </button>
    </div>
  );
}
