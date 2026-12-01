import { ArrowUpRight, LaptopMinimal, Monitor, Waypoints } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SectionHeading } from './SectionHeading';

const steps = [
  { title: '识别设备', detail: '建立可验证身份', icon: LaptopMinimal },
  { title: '择优路径', detail: '找到更合适的连接', icon: Waypoints },
  { title: '进入工作面', detail: '桌面、文件与状态统一呈现', icon: Monitor },
];

export function StartSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section className="atlas-start atlas-wrap" aria-labelledby="how-title">
      <SectionHeading id="how-title" label="运作方式" title="你指方向，司南通连接。"
        description="从设备识别到安全接入，把复杂留给系统。" />
      <ol className="atlas-steps">
        {steps.map(({ title, detail, icon: Icon }, index) => (
          <li key={title}>
            <span className="atlas-steps__icon"><Icon aria-hidden="true" /></span>
            <h3><span>{String(index + 1).padStart(2, '0')}</span> {title}</h3>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
      <Link className="atlas-button" to={isAuthenticated ? '/sinan' : '/auth?mode=register'}>
        立即开始连接 <ArrowUpRight aria-hidden="true" />
      </Link>
    </section>
  );
}
