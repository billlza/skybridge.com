import { SectionHeading } from './SectionHeading';

const metrics = ['连接可用性', '区域内延迟', '节点覆盖', '安全会话'];

export function StatsSection() {
  return (
    <section className="atlas-metrics" aria-labelledby="metrics-title">
      <div className="atlas-wrap">
        <SectionHeading id="metrics-title" title="连接质量，看得见。" />
        <dl className="atlas-columns">
          {metrics.map(label => <div key={label}><dt>{label}</dt><dd>待验证</dd></div>)}
        </dl>
        <p className="atlas-note">实测数据确认后发布</p>
      </div>
    </section>
  );
}
