export function Logo({ withLabel = true }: { withLabel?: boolean }) {
  return (
    <span className="flex items-center font-semibold text-primary leading-none">
      <img
        src="https://oss.x2one.us/system-public/2026/03/08/1772980444320_qqwuhm.webp"
        alt="sass-ai-template"
        width="48"
        height="48"
        style={{ width: '48px', height: '48px' }}
      />
      {withLabel && <span className="ml-3 text-xl">sass-ai-template</span>}
    </span>
  )
}
