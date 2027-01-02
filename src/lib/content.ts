/** Static marketing content shared across pages (team roster, technical notes, FAQs). */

export const team = [
  { initials: 'LM', role: 'Lab & Manufacturing', blurb: 'Synthesis, purification and release QC.' },
  { initials: 'CS', role: 'Customer Success', blurb: 'Order support and technical questions.' },
  { initials: 'AV', role: 'Account Verification', blurb: 'Research account review and compliance.' },
  { initials: 'RD', role: 'Custom Synthesis', blurb: 'Custom sequence, scale-up and quoting.' },
];

export const technicalNotes = [
  {
    href: '/resources/reconstituting-peptides',
    title: 'Reconstituting lyophilized peptides',
    blurb: 'Solvent choice, concentration and storage after reconstitution.',
  },
  {
    href: '/resources/coa-explained',
    title: 'Reading your Certificate of Analysis',
    blurb: 'What each CoA field means and how it maps to your lot.',
  },
  {
    href: '/resources/storage-and-stability',
    title: 'Storage & stability guidelines',
    blurb: 'Recommended temperatures and freeze-thaw handling by product class.',
  },
  {
    href: '/resources/purity-explained',
    title: 'HPLC purity vs. net peptide content',
    blurb: 'Why these two specifications can differ, and which to use for dosing.',
  },
];

export const faqs = [
  {
    q: 'Who can order from Science1?',
    a: 'Products are supplied exclusively to qualified organizations for in vitro laboratory research and preclinical studies — universities, government laboratories, hospital research centers, CROs, and pharmaceutical & biotech R&D groups. Every account is verified before its first order.',
  },
  {
    q: 'How do I open a research account?',
    a: 'Apply from the Account page with your organization\u2019s details. Once verified, you can place orders directly against the catalog or request a custom quote.',
  },
  {
    q: 'Where do I find the Certificate of Analysis for my order?',
    a: 'Enter the lot number printed on your product label into the lot lookup above, or on the homepage, to view and download the lot-specific CoA.',
  },
  {
    q: 'Can I order a custom sequence or quantity that isn\u2019t in the catalog?',
    a: 'Yes — custom peptide and protein synthesis, bulk/scale-up manufacturing and conjugation services are all available on request. Start a request from the Custom synthesis page.',
  },
  {
    q: 'How are products shipped and stored?',
    a: 'Lyophilized products ship at ambient temperature unless otherwise noted; cold-chain items ship on ice packs or dry ice as required. See the technical note on storage & stability for product-specific guidance.',
  },
];
