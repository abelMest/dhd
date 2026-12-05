// One-off: source-checked corrections to "Which digital health framework do you need?" (5 Dec 2026).
// Each pair must match exactly once; nothing is written unless every pair matches.
// Run: node --env-file=.env scripts/data/frameworks-corrections-2026-12-05.mjs
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const ID = 'which-digital-health-framework-do-you-need';
const FIX = [
  ['**[WHO Global Strategy on Digital Health](https://www.who.int/news/item/23-05-2025-world-health-assembly-endorses-extension-of-the-global-digital-health-strategy-to-2027)** (WHO, 2020; extended to 2027 in May 2025)',
   '**[Global Strategy on Digital Health 2020-2027](https://www.who.int/news/item/23-05-2025-world-health-assembly-endorses-extension-of-the-global-digital-health-strategy-to-2027)** (WHO; endorsed in 2020, extended to 2027 in May 2025)'],
  ['Its delivery arm is the [Global Initiative on Digital Health](https://www.who.int/initiatives/gidh), launched in 2024.',
   'Its delivery arm is the [Global Initiative on Digital Health](https://www.who.int/initiatives/gidh), announced in 2023 and launched in February 2024.'],
  ['**[WHO–ITU National eHealth Strategy Toolkit](https://www.who.int/publications-detail-redirect/national-ehealth-strategy-toolkit)** (WHO and ITU, 2012)',
   '**[National eHealth Strategy Toolkit](https://www.who.int/publications-detail-redirect/national-ehealth-strategy-toolkit)** (WHO and ITU, 2012)'],
  ['**[WHO Digital Implementation Investment Guide](https://www.who.int/publications/i/item/9789240010567)** (WHO with partners, 2020)',
   '**[Digital Implementation Investment Guide (DIIG)](https://www.who.int/publications/i/item/9789240010567)** (WHO with partners, 2020)'],
  ['A shorter Quick Deployment Guide comes with it.', 'A shorter Quick Deployment Guide followed in 2022.'],
  ['**Africa CDC Primary Health Care Digitalisation Framework** (validated April 2026)\n\n- Aims to digitalise 90% of primary health care by 2035.',
   '**[Africa CDC Primary Health Care (PHC) Digitalization Framework](https://africacdc.org/download/member-states-statement-on-the-primary-health-care-digitalization-framework/)** (validated by Member States in Addis Ababa, 12 March 2026)\n\n- Aims for 90% digitally enabled primary health care systems by 2035.'],
  ['(WHO; first edition 2018, second edition November 2023)',
   '(WHO; first edition 2018, as the Classification of Digital Health Interventions v1.0; second edition 2023)'],
  ['**[ITU–WHO Digital Health Platform Handbook](https://www.who.int/publications/i/item/9789240013728)** (WHO and ITU, December 2020)',
   '**[Digital Health Platform Handbook: Building a Digital Information Infrastructure (Infostructure) for Health](https://www.who.int/publications/i/item/9789240013728)** (WHO and ITU, December 2020)'],
  ['(OpenHIE community; version 4.0 in 2021, with later updates)', '(OpenHIE community; version 4.0 in 2021, now version 5.2, August 2024)'],
  ['and the **Model Law on Health Data Governance**', 'and the **Model Law on Health Data Governance and Implementation Guide**'],
  ['HELINA has led work with Uganda, Rwanda and Malawi.',
   'Africa CDC and partners are working on it with governments including Cameroon, Malawi, Rwanda, Senegal, South Africa, Uganda and Zambia, and HELINA runs communities of practice in Kenya, Malawi, Rwanda and Uganda.'],
  ['**[Malabo Convention on Cyber Security and Personal Data Protection]', '**[African Union Convention on Cyber Security and Personal Data Protection (Malabo Convention)]'],
  ['About 19 to 20 of 55 Member States had ratified it by 2025–26, according to secondary sources.',
   'According to the AU\'s status list of February 2026, 20 of 55 Member States have ratified it.'],
  ['It has not yet been endorsed by the AU Assembly.', 'It now goes through AU policy processes, with consideration expected in 2027.'],
  ['**[WHO Ethics and Governance of AI for Health](https://www.who.int/publications/i/item/9789240029200)** (June 2021) and **[guidance on large multi-modal models](https://www.who.int/publications/i/item/9789240084759)** (January 2024)',
   '**[Ethics and Governance of Artificial Intelligence for Health](https://www.who.int/publications/i/item/9789240029200)** (WHO, June 2021) and its **[Guidance on Large Multi-Modal Models](https://www.who.int/publications/i/item/9789240084759)** (January 2024)'],
  ['The AU Continental AI Strategy (July 2024)', 'The AU Continental Artificial Intelligence Strategy (July 2024)'],
  ['It is the official tracker for the Global Initiative on Digital Health.',
   'WHO recognises it as the monitoring platform for digital health ecosystems in its Member States, and it is part of the Global Initiative on Digital Health\'s toolbox.'],
  ['(MEASURE Evaluation with US CDC and the Health Data Collaborative, about 2019)', '(MEASURE Evaluation with US CDC and the Health Data Collaborative, 2019)'],
  // Side-by-side table
  ['| WHO Global Strategy on Digital Health | Strategy | 2020, extended to 2027 |', '| Global Strategy on Digital Health 2020-2027 | Strategy | 2020, extended to 2027 |'],
  ['| WHO–ITU eHealth Strategy Toolkit |', '| National eHealth Strategy Toolkit (WHO–ITU) |'],
  ['| WHO Digital Implementation Investment Guide |', '| Digital Implementation Investment Guide (DIIG) |'],
  ['| Africa CDC PHC Digitalisation Framework |', '| Africa CDC Primary Health Care (PHC) Digitalization Framework |'],
  ['| WHO Classification of Digital Interventions |', '| Classification of Digital Interventions, Services and Applications in Health |'],
  ['| ITU–WHO Digital Health Platform Handbook |', '| Digital Health Platform Handbook (WHO–ITU) |'],
  ['| OpenHIE Architecture Specification | Architecture | 2021, later updates |', '| OpenHIE Architecture Specification | Architecture | Version 5.2, 2024 |'],
  ['| AU Health Information Exchange Guidelines |', '| African Union Health Information Exchange Guidelines and Standards |'],
  ['| Health Data Governance Principles and Model Law |', '| Health Data Governance Principles and Model Law on Health Data Governance |'],
  ['| Malabo Convention |', '| AU Convention on Cyber Security and Personal Data Protection (Malabo) |'],
  ['| Continental Health Data Governance Framework |', '| African Continental Health Data Governance Framework |'],
  ['| WHO AI ethics and large model guidance |', '| Ethics and Governance of Artificial Intelligence for Health, and LMM guidance (WHO) |'],
  ['| HIS SOCI Toolkit | Measurement | About 2019 |', '| HIS Stages of Continuous Improvement (SOCI) Toolkit | Measurement | 2019 |'],
  // Sources
  ['- [WHA78 extends the Global Strategy to 2027]', '- [WHA78 extends the Global Strategy on Digital Health to 2027]'],
  ['- [Malabo Convention status](https://au.int/en/treaties/african-union-convention-cyber-security-and-personal-data-protection) (AU)',
   '- [Malabo Convention status](https://au.int/en/treaties/african-union-convention-cyber-security-and-personal-data-protection) (AU, status list of 2 February 2026)\n- [Member States\' statement on the PHC Digitalization Framework](https://africacdc.org/download/member-states-statement-on-the-primary-health-care-digitalization-framework/) (Africa CDC, 2026)\n- [Member States validate the African Continental Health Data Governance Framework](https://africacdc.org/news-item/au-member-states-validate-african-continental-health-data-governance-framework/) (Africa CDC, October 2026)\n- [OpenHIE change log and versioning](https://guides.ohie.org/arch-spec/change-log-and-versioning) (OpenHIE)'],
  ['Checked on 29 November 2026.', 'Checked on 29 November 2026; names, dates and figures rechecked against each publisher on 5 December 2026.'],
];

const db = createClient(process.env.PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { data, error } = await db.from('articles').select('body_md').eq('id', ID).single();
if (error) throw error;
fs.writeFileSync(new URL('./frameworks-body-before-2026-12-05.md', import.meta.url), data.body_md);
let body = data.body_md;
const bad = FIX.filter(([a]) => body.split(a).length !== 2).map(([a]) => a.slice(0, 80));
if (bad.length) { console.log('NOT APPLIED. These did not match exactly once:\n' + bad.join('\n')); process.exit(1); }
for (const [a, b] of FIX) body = body.replace(a, () => b);
const { error: e2 } = await db.from('articles').update({ body_md: body }).eq('id', ID);
console.log(e2 ? e2.message : `applied ${FIX.length} corrections`);
