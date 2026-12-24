/** The full name, stacked: "Northstar" in the wide cut of the heading face over "Office Supply". */
export function Wordmark() {
  return (
    <span className="flex flex-col font-heading leading-none">
      <span className="text-[1.25rem] font-extrabold tracking-tight font-stretch-[112%] sm:text-[1.5rem]">
        Northstar
      </span>{' '}
      <span className="mt-1 text-meta font-semibold text-blue font-stretch-[100%] [.on-dark_&]:text-white">Office Supply</span>
    </span>
  )
}
