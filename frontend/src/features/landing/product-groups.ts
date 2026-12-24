// Descriptions of products. These are not the inquiry categories in the form.
// Shared by the contents list in the hero and the entries below it, so the two cannot drift.
export const productGroups = [
  { id: 'paper', title: 'Paper and writing', items: ['Paper', 'Notebooks', 'Pens and pencils', 'Envelopes'] },
  { id: 'desk-filing', title: 'Desk and filing', items: ['Staplers and tape', 'Clips and pins', 'Files and folders', 'Desk organizers'] },
  { id: 'furniture', title: 'Furniture', items: ['Desks', 'Task chairs', 'Meeting tables', 'Storage and shelving'] },
  { id: 'equipment', title: 'Equipment', items: ['Printers', 'Shredders', 'Labelers', 'Whiteboards'] },
] as const
