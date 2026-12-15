import { redirect } from "next/navigation";

/** The release opens directly into the contract workspace. */
export default function Page() {
  redirect("/app");
}
