export interface EducationEntry {
  id: string;
  degree: string;
  field: string;
  institution: string | null;
  period: string | null;
  location: string | null;
  notes: string;
  placeholderFields: string[];
}

export interface LanguageEntry {
  id: string;
  name: string;
  level: string;
}

/** Education and language facts from the supplied brief. */
export const education: EducationEntry[] = [
  {
    id: "civil-engineering-masters",
    degree: "Master's degree",
    field: "Civil Engineering",
    institution: null,
    period: null,
    location: null,
    notes:
      "Field and degree level come from the supplied brief. University, graduation dates, location, and honors were not included.",
    placeholderFields: ["institution", "period", "location"],
  },
];

export const languages: LanguageEntry[] = [
  {
    id: "english",
    name: "English",
    level: "Advanced",
  },
];
