import { COMPANY } from "@/lib/constants";

const content = `# ${COMPANY.name}

> ${COMPANY.description}

${COMPANY.name} is a technology consulting and product company based in ${COMPANY.hq}, founded in ${COMPANY.foundedYear}. We serve telecom operators, educational institutions, enterprises, and startups with AI-assisted governance, smart campus solutions, enterprise platforms, and managed operations.

## Solutions

- [AI-Assisted Governance](${COMPANY.url}/solutions/ai-assisted-governance): Govern strategy, delivery, risks, vendors and decisions with AI-supported oversight.
- [Smart Campus & Education](${COMPANY.url}/solutions/smart-campus-education): Build AI-ready schools and universities across learning, operations, innovation and careers.
- [Enterprise Solutions](${COMPANY.url}/solutions/enterprise-solutions): Modernize ERP, CRM, workflows, data and operational visibility.
- [AI Agents & Automation](${COMPANY.url}/solutions/ai-agents-automation): Deploy role-based copilots and workflow agents with human oversight.
- [Telecom BSS/OSS](${COMPANY.url}/solutions/telecom-bss-oss): Transform customer lifecycle, orders, inventory, billing, orchestration and delivery governance.

## Platforms

- [AI Governance Layer](${COMPANY.url}/platforms/ai-governance-layer): A unified decision and accountability layer for enterprise transformation.
- [Sprint & Delivery Intelligence](${COMPANY.url}/platforms/sprint-delivery-intelligence): Plan, track and govern execution across teams, vendors, risks and milestones.
- [AI Sales Tracker & CLM](${COMPANY.url}/platforms/ai-sales-tracker-clm): Connect leads, opportunities, follow-ups and lifecycle intelligence.
- [Data Center Management](${COMPANY.url}/platforms/data-center-management): Improve infrastructure visibility, capacity, incidents, assets and operational control.

## Industries

- [Telecom & MSO](${COMPANY.url}/industries/telecom-mso): Domain-led modernization for operators, MSOs and telecom technology teams.
- [Education](${COMPANY.url}/industries/education): AI-ready learning, institutional operations, employability and innovation.
- [Enterprise & SME](${COMPANY.url}/industries/enterprise-sme): Practical enterprise systems and AI automation aligned to growth.

## Company

- [About PMRG](${COMPANY.url}/company/about): Learn about PMRG's mission, values, domain depth and delivery approach.
- [Careers](${COMPANY.url}/company/careers): Join PMRG across technology, consulting, delivery, growth and internships.
- [Insights](${COMPANY.url}/insights): Read practical perspectives on AI governance, telecom, enterprise and education.
- [Success Stories](${COMPANY.url}/success-stories): Real-world outcomes and case studies from our engagements.
- [Partnerships](${COMPANY.url}/partnerships): Our technology and delivery partnerships.
- [Contact](${COMPANY.url}/contact): Get in touch with PMRG Solution.

## Key Information

- **Website**: ${COMPANY.url}
- **Email**: ${COMPANY.email}
- **Phone**: ${COMPANY.phone}
- **Location**: ${COMPANY.address}
- **LinkedIn**: ${COMPANY.social.linkedin}
`;

export async function GET() {
  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
