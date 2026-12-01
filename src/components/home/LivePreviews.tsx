import { useState } from 'react';
import { Check, Circle, CircleCheck, LaptopMinimal, Server } from 'lucide-react';
import { Curve, Dot } from 'recharts';

const checkpoints = ['身份校验', '设备可信', '加密传输'];
const routes = [
  { id: 'direct', label: '直连', middleY: 12 },
  { id: 'relay', label: '中继', middleY: 50 },
  { id: 'backup', label: '备用路径', middleY: 88 },
] as const;
type RouteId = (typeof routes)[number]['id'];

const source = { x: 6, y: 50 };
const destination = { x: 194, y: 50 };

export function ConnectionPreview() {
  return (
    <figure className="atlas-panel atlas-session" aria-label="本地设备到远程主机的安全连接示意">
      <figcaption>界面示意</figcaption>
      <div className="atlas-endpoint"><LaptopMinimal aria-hidden="true" /><span>本地设备</span></div>
      <ol className="atlas-checkpoints">
        {checkpoints.map(label => (
          <li key={label}><span>{label}</span><Check aria-hidden="true" /></li>
        ))}
      </ol>
      <div className="atlas-endpoint"><Server aria-hidden="true" /><span>远程主机</span></div>
    </figure>
  );
}

export function RouteOptimizePreview() {
  const [selected, setSelected] = useState<RouteId>('direct');
  // The active line goes last so the common endpoints stay illuminated.
  const paintOrder = [...routes.filter(route => route.id !== selected), ...routes.filter(route => route.id === selected)];
  return (
    <figure className="atlas-panel atlas-routes" aria-label="连接路线选择示意">
      <figcaption>界面示意</figcaption>
      <div className="atlas-routes__choices" role="group" aria-label="选择示意路线">
        {routes.map(({id, label}) => (
          <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>
            <span>{label}</span>
            {selected === id ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
          </button>
        ))}
      </div>
      <svg className="atlas-routes__plot" viewBox="0 0 200 100" aria-hidden="true">
        {paintOrder.map(({id, middleY}) => {
          const active = id === selected;
          const color = active ? '#f2cda3' : '#9599a3';
          const points = [source, { x: 100, y: middleY }, destination];
          return (
            <g key={id} className={active ? 'atlas-routes__active' : undefined}>
              <Curve points={points} type="bumpX" fill="none" stroke={color}
                strokeWidth={active ? 1.5 : 1} strokeDasharray={active ? undefined : '2 3'} />
              {points.map(point => <Dot key={point.x} cx={point.x} cy={point.y}
                r={active ? 3.4 : 2.6} fill={active ? '#f8e0bf' : color} />)}
            </g>
          );
        })}
      </svg>
      <Server aria-hidden="true" className="atlas-routes__host" />
    </figure>
  );
}
