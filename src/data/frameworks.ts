// The 18 frameworks in "Which digital health framework do you need? An assessment of 18".
// Source of truth is that edition's side-by-side table (checked November 2026). Keep the two in step.
export type Group = 'Strategy' | 'Architecture' | 'Governance' | 'Measurement';
export type Tools = 'yes' | 'partly' | 'notyet' | 'no';
export type Africa = 'yes' | 'partly' | 'no';

export interface Framework {
  name: string;
  group: Group;
  year: number; // year of the latest version, for the timeline
  version: string; // as written in the edition
  audience: string;
  tools: Tools;
  toolsNote: string;
  africa: Africa;
}

export const FRAMEWORKS: Framework[] = [
  { name: 'Global Strategy on Digital Health 2020-2027', group: 'Strategy', year: 2020, version: '2020, extended to 2027', audience: 'Ministers', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'National eHealth Strategy Toolkit (WHO–ITU)', group: 'Strategy', year: 2012, version: '2012', audience: 'Ministries', tools: 'partly', toolsNote: 'Partly (structure, templates)', africa: 'no' },
  { name: 'Digital Implementation Investment Guide (DIIG)', group: 'Strategy', year: 2020, version: '2020', audience: 'Planners', tools: 'yes', toolsNote: 'Yes (costing steps)', africa: 'no' },
  { name: 'Principles for Digital Development', group: 'Strategy', year: 2024, version: '2024', audience: 'Funders, builders', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'Africa CDC Digital Transformation Strategy', group: 'Strategy', year: 2023, version: '2023', audience: 'Africa CDC, Member States', tools: 'no', toolsNote: 'No', africa: 'yes' },
  { name: 'Africa CDC Primary Health Care (PHC) Digitalization Framework', group: 'Strategy', year: 2026, version: 'Validated March 2026', audience: 'Member States', tools: 'notyet', toolsNote: 'Not yet', africa: 'yes' },
  { name: 'Classification of Digital Interventions, Services and Applications in Health', group: 'Architecture', year: 2023, version: '2023', audience: 'All', tools: 'yes', toolsNote: 'Yes (code list)', africa: 'no' },
  { name: 'WHO SMART Guidelines', group: 'Architecture', year: 2026, version: 'Ongoing since 2021', audience: 'Programmes, developers', tools: 'yes', toolsNote: 'Yes (kits, FHIR content)', africa: 'no' },
  { name: 'Digital Health Platform Handbook (WHO–ITU)', group: 'Architecture', year: 2020, version: '2020', audience: 'Architects', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'OpenHIE Architecture Specification', group: 'Architecture', year: 2024, version: 'Version 5.2, 2024', audience: 'Architects', tools: 'yes', toolsNote: 'Yes (specification)', africa: 'no' },
  { name: 'African Union Health Information Exchange Guidelines and Standards', group: 'Architecture', year: 2023, version: '2023', audience: 'Member States', tools: 'partly', toolsNote: 'Partly (standards maps)', africa: 'yes' },
  { name: 'Health Data Governance Principles and Model Law on Health Data Governance', group: 'Governance', year: 2022, version: '2022, model law since', audience: 'Lawmakers, regulators', tools: 'yes', toolsNote: 'Yes (law assessment tool)', africa: 'partly' },
  { name: 'AU Data Policy Framework', group: 'Governance', year: 2022, version: '2022', audience: 'Governments', tools: 'partly', toolsNote: 'Partly (self-assessment)', africa: 'yes' },
  { name: 'AU Convention on Cyber Security and Personal Data Protection (Malabo)', group: 'Governance', year: 2023, version: 'In force 2023', audience: 'Governments', tools: 'no', toolsNote: 'No', africa: 'yes' },
  { name: 'African Continental Health Data Governance Framework', group: 'Governance', year: 2026, version: 'Validated October 2026', audience: 'Member States', tools: 'notyet', toolsNote: 'Not yet', africa: 'yes' },
  { name: 'Ethics and Governance of Artificial Intelligence for Health, and LMM guidance (WHO)', group: 'Governance', year: 2024, version: '2021, 2024', audience: 'Regulators, developers', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'Global Digital Health Monitor', group: 'Measurement', year: 2026, version: 'Ongoing', audience: 'Ministries, funders', tools: 'yes', toolsNote: 'Yes (indicators)', africa: 'no' },
  { name: 'HIS Stages of Continuous Improvement (SOCI) Toolkit', group: 'Measurement', year: 2019, version: '2019', audience: 'HIS teams', tools: 'yes', toolsNote: 'Yes (Excel, DHIS2 app)', africa: 'no' },
];

export const GROUPS: Group[] = ['Strategy', 'Architecture', 'Governance', 'Measurement'];
export const TOOLS_LABEL: Record<Tools, string> = { yes: 'Usable tools', partly: 'Partly', notyet: 'Not yet', no: 'No tools' };
export const AFRICA_LABEL: Record<Africa, string> = { yes: 'Published by an African body', partly: 'Partly', no: 'Global body' };

// Countries named in the edition. SMART kits: Muliokela et al., JMIR Med Inform 2025.
// Model law: governments Africa CDC and partners are working with on health data governance law (rechecked 5 Dec 2026).
export const SMART_COUNTRIES = ['Ethiopia', 'Ghana', 'Malawi', 'Zambia', 'Zimbabwe'];
export const MODEL_LAW_COUNTRIES = ['Cameroon', 'Malawi', 'Rwanda', 'Senegal', 'South Africa', 'Uganda', 'Zambia'];
