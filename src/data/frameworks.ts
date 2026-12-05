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
  { name: 'WHO Global Strategy on Digital Health', group: 'Strategy', year: 2020, version: '2020, extended to 2027', audience: 'Ministers', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'WHO–ITU eHealth Strategy Toolkit', group: 'Strategy', year: 2012, version: '2012', audience: 'Ministries', tools: 'partly', toolsNote: 'Partly (structure, templates)', africa: 'no' },
  { name: 'WHO Digital Implementation Investment Guide', group: 'Strategy', year: 2020, version: '2020', audience: 'Planners', tools: 'yes', toolsNote: 'Yes (costing steps)', africa: 'no' },
  { name: 'Principles for Digital Development', group: 'Strategy', year: 2024, version: '2024', audience: 'Funders, builders', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'Africa CDC Digital Transformation Strategy', group: 'Strategy', year: 2023, version: '2023', audience: 'Africa CDC, Member States', tools: 'no', toolsNote: 'No', africa: 'yes' },
  { name: 'Africa CDC PHC Digitalisation Framework', group: 'Strategy', year: 2026, version: '2026', audience: 'Member States', tools: 'notyet', toolsNote: 'Not yet', africa: 'yes' },
  { name: 'WHO Classification of Digital Interventions', group: 'Architecture', year: 2023, version: '2023', audience: 'All', tools: 'yes', toolsNote: 'Yes (code list)', africa: 'no' },
  { name: 'WHO SMART Guidelines', group: 'Architecture', year: 2026, version: 'Ongoing since 2021', audience: 'Programmes, developers', tools: 'yes', toolsNote: 'Yes (kits, FHIR content)', africa: 'no' },
  { name: 'ITU–WHO Digital Health Platform Handbook', group: 'Architecture', year: 2020, version: '2020', audience: 'Architects', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'OpenHIE Architecture Specification', group: 'Architecture', year: 2021, version: '2021, later updates', audience: 'Architects', tools: 'yes', toolsNote: 'Yes (specification)', africa: 'no' },
  { name: 'AU Health Information Exchange Guidelines', group: 'Architecture', year: 2023, version: '2023', audience: 'Member States', tools: 'partly', toolsNote: 'Partly (standards maps)', africa: 'yes' },
  { name: 'Health Data Governance Principles and Model Law', group: 'Governance', year: 2022, version: '2022, model law since', audience: 'Lawmakers, regulators', tools: 'yes', toolsNote: 'Yes (law assessment tool)', africa: 'partly' },
  { name: 'AU Data Policy Framework', group: 'Governance', year: 2022, version: '2022', audience: 'Governments', tools: 'partly', toolsNote: 'Partly (self-assessment)', africa: 'yes' },
  { name: 'Malabo Convention', group: 'Governance', year: 2023, version: 'In force 2023', audience: 'Governments', tools: 'no', toolsNote: 'No', africa: 'yes' },
  { name: 'Continental Health Data Governance Framework', group: 'Governance', year: 2026, version: 'Validated 2026', audience: 'Member States', tools: 'notyet', toolsNote: 'Not yet', africa: 'yes' },
  { name: 'WHO AI ethics and large model guidance', group: 'Governance', year: 2024, version: '2021, 2024', audience: 'Regulators, developers', tools: 'no', toolsNote: 'No', africa: 'no' },
  { name: 'Global Digital Health Monitor', group: 'Measurement', year: 2026, version: 'Ongoing', audience: 'Ministries, funders', tools: 'yes', toolsNote: 'Yes (indicators)', africa: 'no' },
  { name: 'HIS SOCI Toolkit', group: 'Measurement', year: 2019, version: 'About 2019', audience: 'HIS teams', tools: 'yes', toolsNote: 'Yes (Excel, DHIS2 app)', africa: 'no' },
];

export const GROUPS: Group[] = ['Strategy', 'Architecture', 'Governance', 'Measurement'];
export const TOOLS_LABEL: Record<Tools, string> = { yes: 'Usable tools', partly: 'Partly', notyet: 'Not yet', no: 'No tools' };
export const AFRICA_LABEL: Record<Africa, string> = { yes: 'Published by an African body', partly: 'Partly', no: 'Global body' };

// Countries named in the edition (SMART kits: JMIR 2025; model law work led by HELINA).
export const SMART_COUNTRIES = ['Ethiopia', 'Ghana', 'Malawi', 'Zambia', 'Zimbabwe'];
export const MODEL_LAW_COUNTRIES = ['Uganda', 'Rwanda', 'Malawi'];
