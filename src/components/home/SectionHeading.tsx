interface SectionHeadingProps {
  id: string;
  title: string;
  label?: string;
  description?: string;
}

export function SectionHeading({ id, title, label, description }: SectionHeadingProps) {
  return (
    <header className="atlas-heading">
      {label && <p className="atlas-heading__label">{label}</p>}
      <h2 id={id}>{title}</h2>
      {description && <p className="atlas-heading__description">{description}</p>}
    </header>
  );
}
