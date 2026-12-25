export interface EducationEntry {
  id: string;
  degree: string;
  field: string;
  institution: string;
  period: string;
  location: string;
  notes: string | null;
}

export interface LanguageEntry {
  id: string;
  name: string;
  level: string;
}

/** Education and language facts from Mohsen's resume. */
export const education: EducationEntry[] = [
  {
    id: "civil-engineering-masters",
    degree: "Master's degree",
    field: "Civil Engineering",
    institution: "Islamic Azad University, Hamedan",
    period: "2016 – 2020",
    location: "Hamedan, Iran",
    notes: null,
  },
];

export const languages: LanguageEntry[] = [
  {
    id: "english",
    name: "English",
    level: "Advanced",
  },
];
