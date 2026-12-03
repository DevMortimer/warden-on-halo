import data from "./results.json";
import type { CompareResult } from "@/lib/compare";

export interface SampleResult {
  id: string;
  label: string;
  result: CompareResult;
}

export const SAMPLE_RESULTS = data as unknown as SampleResult[];
