export type ModStatus = "pending" | "approved" | "rejected";

export type Mod = {
  id: string;
  slug: string;
  title: string;
  description: string;
  author: string | null;
  photo_url: string | null;
  modsfire_url: string | null;
  source_link: string | null;
  file_path: string | null;
  status: ModStatus;
  submitted_by: string | null;
  created_at: string;
};
