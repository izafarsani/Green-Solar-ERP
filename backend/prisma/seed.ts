import { PrismaClient, LeadStatus, PropertyType, SurveyStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.lead.count();
  if (existing > 0) {
    console.log(`Database already has ${existing} leads. Skipping seed.`);
    return;
  }

  const lead1 = await prisma.lead.create({
    data: {
      fullName: "Amina Siddiqui",
      email: "amina.siddiqui@example.com",
      phone: "+92-300-1122334",
      city: "Lahore",
      address: "42-B Gulberg III",
      propertyType: PropertyType.RESIDENTIAL,
      estimatedKw: 10.5,
      monthlyBillUsd: 260,
      status: LeadStatus.SURVEY_SCHEDULED,
      source: "Website Inquiry",
      notes: "Interested in 10kW hybrid system with lithium battery backup.",
    },
  });

  const lead2 = await prisma.lead.create({
    data: {
      fullName: "Usman Tariq",
      email: "usman@tariqtextiles.example.com",
      phone: "+92-321-5566778",
      company: "Tariq Textiles",
      city: "Faisalabad",
      address: "Industrial Estate Plot 18",
      propertyType: PropertyType.INDUSTRIAL,
      estimatedKw: 120,
      monthlyBillUsd: 4200,
      status: LeadStatus.PROPOSAL_SENT,
      source: "Referral",
      notes: "Warehouse rooftop survey completed. Reviewing net-metering quote.",
    },
  });

  const lead3 = await prisma.lead.create({
    data: {
      fullName: "Zainab Malik",
      email: "zainab@example.com",
      phone: "+92-333-9988776",
      city: "Islamabad",
      address: "Street 14, Sector F-10/2",
      propertyType: PropertyType.RESIDENTIAL,
      estimatedKw: 7.5,
      monthlyBillUsd: 185,
      status: LeadStatus.NEW,
      source: "Facebook Campaign",
      notes: "Requested callback after 5 PM.",
    },
  });

  await prisma.siteSurvey.createMany({
    data: [
      {
        leadId: lead1.id,
        scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        surveyorName: "Bilal Ahmed",
        status: SurveyStatus.SCHEDULED,
        roofType: "RCC Flat",
        roofAreaSqm: 110,
        recommendedKw: 10,
        shadingNotes: "Minor afternoon shade on west parapet wall.",
      },
      {
        leadId: lead2.id,
        scheduledAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        surveyorName: "Hamza Raza",
        status: SurveyStatus.COMPLETED,
        roofType: "Metal Shed",
        roofAreaSqm: 950,
        recommendedKw: 120,
        shadingNotes: "Clear southern exposure, no major obstructions.",
        findings: "Structural load approved for 580W bifacial panels.",
      },
    ],
  });

  console.log(`Seeded 3 leads (${lead1.fullName}, ${lead2.fullName}, ${lead3.fullName}) and 2 site surveys.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
