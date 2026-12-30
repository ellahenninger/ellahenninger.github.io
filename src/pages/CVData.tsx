import React from 'react';

export interface CVSection {
    title: string;
    items: CVItemData[];
}

export interface CVItemData {
    years?: string;
    title?: string;
    /** Short name for the timeline */
    short?: string;
    /** Language level on the six-step European scale (A1 = 1, C2 = 6) */
    level?: number;
    content?: string | React.ReactNode;
}

export const cvSections: CVSection[] = [
    {
        title: 'Education',
        items: [
            {
                years: 'since July 2023',
                title: 'PhD in Political Science – ETH Zurich',
                short: 'ETH Zurich',
                content: `Chair for International Political Economy and Environmental Politics
SNIS Project “Designing Environmentally Effective and Politically Feasible Policies for Cleaner Urban Air in the Global South”`,
            },
            {
                years: 'Sept. 2021 – June 2023',
                title: 'Master of Arts in Political Science – University of Mannheim',
                short: 'Mannheim',
                content: 'MA Thesis “The Environmental Price of Economic Inequality – Decomposing the Effect of Income Disparities on Exposure to Air Pollution”',
            },
            {
                years: 'Aug. 2022 – Dec. 2022',
                title: 'Exchange Student at the School of Public and European Affairs, Sciences Po Paris',
                short: 'Paris',
            },
            {
                years: 'Oct. 2018 – Sept. 2021',
                title: 'Bachelor of Arts (Dual-subject) Geography and Political Science – University of Münster',
                short: 'Münster',
                content: 'BA Thesis “Analysis of the wind directions at two nearby meteorological stations”',
            },
            {
                years: 'Oct. 2017 – July 2018',
                title: 'Studium Generale – University of Tübingen, Leibniz Kolleg',
                short: 'Tübingen',
            },
        ],
    },
    {
        title: 'Working Experience',
        items: [
            {
                years: 'Jan. 2022 – May 2023',
                title: 'Research Assistant',
                short: 'Research',
                content: `Chair for Quantitative Methods in the Social Sciences (Prof. Thomas Gschwend), University of Mannheim
Data collection, manual video annotation, and further research assistance`,
            },
            {
                years: 'Apr. 2021 – Sept. 2021',
                title: 'Tutor',
                content: `Research Unit Comparative Public Policy-Analysis and Empirical Methods (Prof. Oliver Treib), Institute of Political Science, University of Münster
Three weekly tutorials on various empirical methods and government activity`,
            },
            {
                years: 'Oct. 2020 – March 2021',
                title: 'Tutor',
                content: `Research Unit Empirical Methods (Prof. Bernd Schlipphak), Institute of Political Science, University of Münster
Two weekly tutorials on OLS regression and maximum likelihood estimation`,
            },
        ],
    },
    {
        title: 'Scholarships',
        items: [
            {
                years: 'Sept. 2022 – May 2023',
                title: 'Associate Membership at the Center for Doctoral Studies in Social and Behavioral Sciences of the University of Mannheim',
                short: 'Mannheim',
            },
            {
                years: 'Oct. 2019 – Sept. 2021',
                title: 'ProTalent Scholarship of the University of Münster',
                short: 'ProTalent',
            },
        ],
    },
    {
        title: 'Skills',
        items: [
            { title: 'Computing', content: 'R, LaTeX, Office Programs' },
            { title: 'German', content: 'Mother Tongue', level: 6 },
            { title: 'English', content: 'Fluent (TOEFL iBT 113/120)', level: 5 },
            { title: 'French', content: 'Advanced (B2)', level: 4 },
            { title: 'Spanish', content: 'Basic (B1)', level: 3 },
        ],
    },
    {
        title: 'Publications',
        items: [
            {
                years: '2026',
                content: <span><strong>Henninger, E.</strong>, Fournier De Lauriere, C., Nabilla, A., Moolla, R., & Smith, E. K. (2026). Global blind spots in air pollution public opinion: an LLM-assisted mapping of research coverage and survey availability. <i>Environmental Research Letters</i> <a href="https://iopscience.iop.org/article/10.1088/1748-9326/ae7132" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
            {
                years: '2026',
                content: <span><strong>Henninger, E.</strong>, Smith, E. K., Fournier de Lauriere, C., Koubi, V., Moolla, R., Beiser-McGrath, L., & Bernauer, T. (2026). Public support for clean-air action in polluted cities: Air pollution policy. <i>Nature Cities</i>: 1-2. <a href="https://doi.org/10.1038/s44284-026-00455-7" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
            {
                years: '2026',
                content: <span>Smith, E. K., <strong>Henninger, E.</strong>, Fournier de Lauriere, C., Koubi, V., Moolla, R., Beiser-McGrath, L. F., & Bernauer, T. (2026). Strong demand for clean air policies in Majority World cities. <i>Nature Cities</i>: 1-14. <a href="https://doi.org/10.1038/s44284-026-00451-x" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
            {
                years: '2025',
                content: <span>Bernauer T, Böhmelt T, <strong>Henninger E.</strong> (2025): Shifting environmental pollution abroad contributes to lower emissions in democracies. <i>PLOS Clim.</i> 4(5): e0000602. <a href="https://doi.org/10.1371/journal.pclm.0000602" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
            {
                years: '2025',
                content: <span>Smith, E. K, Fournier de Lauriere, C, <strong>Henninger E.</strong> (2025): Persistent inequalities in global air quality monitoring should not delay pollution mitigation. <i>PNAS</i> 122(18): e2423259122. <a href="https://doi.org/10.1073/pnas.2423259122" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
            {
                years: '2025',
                content: <span>Bernauer T, Böhmelt T, <strong>Henninger E.</strong> (2025): Can Democracy Protect Lower-Income Countries From Becoming Pollution Havens? <i>The Journal of Environment & Development.</i> 0(0): 1-20. <a href="https://doi.org/10.1177/10704965251317436" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
            {
                years: '2024',
                content: <span><strong>Henninger E</strong>, Smith KE. (2024): Beyond the haze: Decomposing the effect of economic inequality on global air quality from 2000 to 2020. <i>Ecological Economics.</i> 222(108210): 1-12. <a href="https://doi.org/10.1016/j.ecolecon.2024.108210" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
            {
                years: '2022',
                content: <span>Klemm O, Ahrens A, Arnswald M, Bethke R, Berger DF, Blankenhaus K, Blauth L, Breuer B, Buchholz S, Burek F, Ehrnsperger L, Funken S, <strong>Henninger E</strong>, Hohl J, Jöllenbeck N, Kirgasser P, Kuhls M, Paas B, Roters LA, Schaller C, Schlüter H. (2022): The Impact of Traffic and Meteorology on Urban Particle Mass and Particle Number Concentrations: Student-Led Studies Using Mobile Measurements before, during, and after the COVID-19 Pandemic Lockdowns. <i>Atmosphere.</i> 13(62): 1-16. <a href="https://doi.org/10.3390/atmos13010062" target="_blank" rel="noopener noreferrer">doi</a></span>,
            },
        ],
    },
    {
        title: 'Reviews',
        items: [
            { content: 'Journal of European Public Policy, British Journal of Political Science, Environmental Politics, Global Environmental Politics, Environment and Development Economics' },
        ],
    },
    {
        title: 'Conferences',
        items: [
            { content: '2026 SPSA' },
            { content: '2025 Environmental Politics and Governance, ECPR, SPSA' },
            { content: '2024 EPSA, SPSA' },
        ],
    },
    {
        title: 'Workshops and Summer Schools',
        items: [
            { content: '2026 Second Annual Workshop Sustainable Social Policy Research Hub, LSE.' },
            { content: '2025 Workshop on Climate Change, Inequality, and Policy Contestation, LSE.' },
            { content: '2024 GESIS Workshop Multi-level Structural Equation Modeling, Mannheim.' },
            { content: '2024 GESIS Workshop Cross-cultural Survey Design and Questionnaire Translation and Pretesting.' },
            { content: '2024 GESIS Workshop Earth Observational Data in the Social Sciences, Cologne.' },
            { content: '2023 GESIS Workshop Geodata and Spatial Regression Analysis, Mannheim.' },
            { content: '2023 Summer School Women in Political Methodology, Basel.' },
            { content: '2023 GESIS Workshop Earth Observational Data in the Social Sciences, Cologne.' },
        ],
    },
];
