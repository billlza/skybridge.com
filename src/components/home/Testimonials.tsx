import { LaptopMinimal, Settings, ShieldCheck } from 'lucide-react';
import { SectionHeading } from './SectionHeading';

const stories = [
  { title: '跨地域协作', icon: LaptopMinimal },
  { title: '远程运维', icon: Settings },
  { title: '安全接入', icon: ShieldCheck },
];

export function Testimonials() {
  return (
    <section className="atlas-stories" aria-labelledby="stories-title">
      <div className="atlas-wrap">
        <SectionHeading id="stories-title" label="客户故事" title="不必只听我们说。" />
        <ul className="atlas-columns">
          {stories.map(({title, icon: Icon}) => (
            <li key={title}><h3><Icon aria-hidden="true" />{title}</h3><p>真实案例待补充</p></li>
          ))}
        </ul>
        <p className="atlas-note">案例与评价经授权后展示</p>
      </div>
    </section>
  );
}
