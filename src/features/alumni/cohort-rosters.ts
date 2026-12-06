import type { StaticImageData } from "next/image";

import affan from "../../assets/team/affan.jpg";
import ashiti from "../../assets/team/ashiti.jpg";
import audrey from "../../assets/team/audrey.jpg";
import carina from "../../assets/team/carina.jpg";
import evan from "../../assets/team/evan.jpg";
import harvey from "../../assets/team/harvey.jpg";
import jennifer from "../../assets/team/jennifer.jpg";
import jocelyn from "../../assets/team/jocelyn.jpg";
import laura from "../../assets/team/laura.jpg";
import laurel from "../../assets/team/laurel.jpg";
import lecia from "../../assets/team/lecia.jpg";
import marianna from "../../assets/team/marianna.jpg";
import pranav from "../../assets/team/pranav.jpg";
import ronin from "../../assets/team/ronin.jpg";
import sophia from "../../assets/team/sophia.jpg";
import uttej from "../../assets/team/uttej.jpg";
import { CURRENT_TEAM } from "./current-team";

export interface CohortMember {
  name: string;
  department?: string;
  title: string;
  description?: string;
  image?: string | StaticImageData;
  linkedin?: string;
}

export const TEAM_2024_2025: readonly CohortMember[] = [
  { name: "Ray Wang", department: "Leadership", title: "President", description: "Cohere", image: "/alumni/historical/2024-2025/ray-wang.jpg", linkedin: "https://ca.linkedin.com/in/raywang-ca" },
  { name: "Vivek Jariwala", department: "Leadership", title: "President", description: "Customer Solutions Manager @ Amazon Web Services", image: "/alumni/historical/2024-2025/vivek-jariwala.jpg", linkedin: "https://ca.linkedin.com/in/vivek-jariwala" },
  { name: "Jarry Wu", department: "Design & Community", title: "Executive", description: "Consultant @ Konrad", image: "/alumni/historical/2024-2025/jarry-wu.jpg", linkedin: "https://ca.linkedin.com/in/jarry-wu" },
  { name: "Bonnie Qiu", department: "Design & Community", title: "Executive", description: "Data & Operations @ Super.com", image: "/alumni/historical/2024-2025/bonnie-qiu.jpg", linkedin: "https://ca.linkedin.com/in/bonnie-qiu" },
  { name: "Charlotte Lemon", department: "Design & Community", title: "Executive", description: "Product Designer @ Stealth", image: "/alumni/historical/2024-2025/charlotte-lemon.jpg", linkedin: "https://ca.linkedin.com/in/charlotte-lemon" },
  { name: "Kyle Chen", department: "Development", title: "Executive", description: "Software Engineer @ Shopify", image: "/alumni/historical/2024-2025/kyle-chen.jpg", linkedin: "https://www.linkedin.com/in/kyleechen/" },
  { name: "Noah Xu", department: "Development", title: "Executive", description: "Summer Associate @ Boston Consulting Group (BCG)", image: "/alumni/historical/2024-2025/noah-xu.jpg", linkedin: "https://ca.linkedin.com/in/noah-z-xu" },
  { name: "Daniel Pang", department: "Events", title: "Executive", image: "/alumni/historical/2024-2025/daniel-pang.jpg", linkedin: "https://ca.linkedin.com/in/-danielpang" },
  { name: "Erin Hu", department: "Expedition", title: "Executive", description: "Consultant @ Oracle", image: "/alumni/historical/2024-2025/erin-hu.jpg", linkedin: "https://ca.linkedin.com/in/huerin" },
  { name: "Belinda Zhao", department: "Expedition", title: "Executive", description: "Research Analyst, Market Strategy & Understanding @ Ipsos", image: "/alumni/historical/2024-2025/belinda-zhao.jpg", linkedin: "https://www.linkedin.com/in/belindaaz/" },
  { name: "Mayo Olusanya", department: "Events", title: "Executive", description: "Founder @ Western Transportation Engineering Club", image: "/alumni/historical/2024-2025/mayo-olusanya.jpg", linkedin: "https://ca.linkedin.com/in/mayoolusanya" },
  { name: "Bruce Liu", department: "Events", title: "Executive", description: "Growth Product Manager Intern @ Loop Financial", image: "/alumni/historical/2024-2025/bruce-liu.jpg", linkedin: "https://ca.linkedin.com/in/bliu445" },
  { name: "Sophia Ma", department: "Events", title: "Executive", description: "Operations @ Contrario", image: "/alumni/historical/2024-2025/sophia-ma.jpg", linkedin: "https://www.linkedin.com/in/ma-sophia" },
  { name: "Izzie Pewarchuk", department: "Flagship", title: "Executive", description: "Technology Consultant Intern @ EY", image: "/alumni/historical/2024-2025/izzie-pewarchuk.jpg", linkedin: "https://www.linkedin.com/in/ipewar/" },
  { name: "Bianca Bhardwaj", department: "Flagship", title: "Executive", description: "AI / Strategy @ CIBC", image: "/alumni/historical/2024-2025/bianca-bhardwaj.jpg", linkedin: "https://ca.linkedin.com/in/biancabhardwaj" },
  { name: "Joy Zheng", department: "Mentorship", title: "Executive", description: "Software Engineering @ Patreon", image: "/alumni/historical/2024-2025/joy-zheng.jpg", linkedin: "https://ca.linkedin.com/in/joy-zheng8" },
  { name: "Grace Zhou", department: "Mentorship", title: "Executive", description: "Product Manager @ Stealth", image: "/alumni/historical/2024-2025/grace-zhou.jpg", linkedin: "https://ca.linkedin.com/in/grace-zhou-6364b717b" },
  { name: "Ana Balteanu", department: "Mentorship", title: "Executive", description: "Full Stack Developer @ RBC", image: "/alumni/historical/2024-2025/ana-balteanu.jpg", linkedin: "https://ca.linkedin.com/in/ana-balteanu" },
  { name: "Sarah Huang", department: "Social", title: "Executive", description: "Associate Product Manager Intern, Google Labs @ Google", image: "/alumni/historical/2024-2025/sarah-huang.jpg", linkedin: "https://www.linkedin.com/in/sarahpeihuang" },
  { name: "Dennis Zhang", department: "Social", title: "Executive", description: "Intern @ AMD", image: "/alumni/historical/2024-2025/dennis-zhang.jpg", linkedin: "https://ca.linkedin.com/in/dennis-zhang99" },
];

export const TEAM_2025_2026: readonly CohortMember[] = [
  { name: "Jocelyn Chang", department: "Leadership", title: "Co-President", description: "Software Engineer, Cell Engineering @ Tesla", image: jocelyn, linkedin: "https://www.linkedin.com/in/jocelyn-chang-a710921b7/" },
  { name: "Ronin Williams-Young", department: "Leadership", title: "Co-President", description: "Software Engineer @ Manulife", image: ronin, linkedin: "https://www.linkedin.com/in/ronin-williams-young/" },
  { name: "Audrey Li", department: "Communications", title: "Executive", description: "Product @ Kiyoko Beauty", image: audrey, linkedin: "https://www.linkedin.com/in/audreylii/" },
  { name: "Laura Caraccio", department: "Communications", title: "Executive", description: "Impact Investing Summer Analyst @ SVX", image: laura, linkedin: "https://www.linkedin.com/in/laura-caraccio/" },
  { name: "Jennifer Cao", department: "Development", title: "Executive", description: "Engineering @ Citi", image: jennifer, linkedin: "https://www.linkedin.com/in/jenniferrcao/" },
  { name: "Laurel Dong", department: "Social", title: "Executive", description: "Summer Strategy Analyst @ Accenture", image: laurel, linkedin: "https://www.linkedin.com/in/laurel-dong/" },
  { name: "Harvey Zhu", department: "Social", title: "Executive", description: "Strategy Analyst Intern @ Capital One", image: harvey, linkedin: "https://www.linkedin.com/in/harvey-zhu/" },
  { name: "Uttej Mannava", department: "Sponsorship", title: "Executive", description: "Point72", image: uttej, linkedin: "https://www.linkedin.com/in/-um/" },
  { name: "Ashiti Patel", department: "Sponsorship", title: "Executive", description: "Data Scientist, AI2 Marketing @ TD", image: ashiti, linkedin: "https://www.linkedin.com/in/ashiti-patel/" },
  { name: "Evan Woo", department: "Expedition", title: "Executive", description: "Consulting Intern @ Oliver Wyman", image: evan, linkedin: "https://www.linkedin.com/in/evan-woo/" },
  { name: "Affan Bhimani", department: "Expedition", title: "Executive", description: "Analyst @ PJT Partners", image: affan, linkedin: "https://www.linkedin.com/in/affan-bhimani-9297361bb/" },
  { name: "Pranav Arora", department: "Flagship", title: "Executive", description: "IT Risk Advisory Intern @ KPMG Canada", image: pranav, linkedin: "https://www.linkedin.com/in/pranav-arora-ca/" },
  { name: "Carina Luo", department: "Flagship", title: "Executive", description: "Industrial Placement Analyst @ Morgan Stanley", image: carina, linkedin: "https://www.linkedin.com/in/carina-luo/" },
  { name: "Sophia Yuan", department: "Careers", title: "Executive", description: "Digital Marketing LDP Intern @ Burger King", image: sophia, linkedin: "https://www.linkedin.com/in/sophiay888/" },
  { name: "Marianna Speranza", department: "Careers", title: "Executive", description: "AI & Data Intern @ IBM", image: marianna, linkedin: "https://www.linkedin.com/in/mariannasperanza/" },
  { name: "Lecia Cheng", department: "Careers", title: "Executive", description: "Technical Program Management @ Crusoe", image: lecia, linkedin: "https://www.linkedin.com/in/lecia-cheng/" },
];

export const TEAM_2023_2024: readonly CohortMember[] = [
  { name: "Carrie Lu", department: "Leadership", title: "Co-President", description: "Software Engineer @ Microsoft", image: "/alumni/historical/2023-2024/carrie-lu.jpg", linkedin: "https://www.linkedin.com/in/carrielu02/" },
  { name: "Mohamed Mohamed", department: "Leadership", title: "Co-President", description: "Consultant @ Isaac Operations", image: "/alumni/historical/2023-2024/mohamed-mohamed.png", linkedin: "https://www.linkedin.com/in/mohamed-mohamed7/" },
  { name: "Sharon Peng", title: "Executive", description: "Software Engineer @ Microsoft", image: "/alumni/historical/2023-2024/sharon-peng.jpg", linkedin: "https://www.linkedin.com/in/pengsharon/" },
  { name: "Ansel Zeng", title: "Executive", description: "Operations Engineer @ USC Information Sciences Institute", image: "/alumni/historical/2023-2024/ansel-zeng.jpg", linkedin: "https://www.linkedin.com/in/anselzeng/" },
  { name: "Molly Chen", title: "Executive", description: "Consultant @ Monitor Deloitte", image: "/alumni/historical/2023-2024/molly-chen.jpg", linkedin: "https://www.linkedin.com/in/mollychen2/" },
  { name: "Karen Truong", title: "Executive", description: "Consultant @ EY", image: "/alumni/historical/2023-2024/karen-truong.jpg", linkedin: "https://www.linkedin.com/in/karentruong17/" },
  { name: "Justin Yan", title: "Executive", description: "Product / Technology @ Microsoft", image: "/alumni/historical/2023-2024/justin-yan.JPG", linkedin: "https://www.linkedin.com/in/justinyan13/" },
  { name: "Laura Zhao", title: "Executive", description: "Product Designer @ RightOn Education", image: "/alumni/historical/2023-2024/laura-zhao.jpg", linkedin: "https://www.linkedin.com/in/lauraazhao/" },
  { name: "Emily Lao", title: "Executive", description: "RBC Capital Markets", image: "/alumni/historical/2023-2024/emily-lao.jpg", linkedin: "https://www.linkedin.com/in/elao/" },
  { name: "Mylan Nguyen", title: "Executive", description: "Technology / Business Transformation Consulting @ PwC Canada", image: "/alumni/historical/2023-2024/mylan-nguyen.jpg", linkedin: "https://www.linkedin.com/in/mylan-nguyen/" },
  { name: "Amr Mohamed", title: "Executive", description: "Healthcare Quality / Innovation @ London Health Sciences Centre", image: "/alumni/historical/2023-2024/amr-mohamed.png", linkedin: "https://www.linkedin.com/in/amr-mohamed1/" },
];

export const COHORT_ROSTERS: Readonly<Record<string, readonly CohortMember[]>> = {
  "2026-2027": CURRENT_TEAM,
  "2025-2026": TEAM_2025_2026,
  "2024-2025": TEAM_2024_2025,
  "2023-2024": TEAM_2023_2024,
};
