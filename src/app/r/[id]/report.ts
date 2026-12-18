import "server-only";
import { cache } from "react";
import { reports } from "@/lib/reports/server";

/** One read per request, shared by the page, its metadata and its image. */
export const loadReport = cache((id: string) => reports.get(id));
