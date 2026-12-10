import React from "react";
import styles from "@/app/styles/ui.module.css";

type Props = {
  children: React.ReactNode;
  className?: string;
};

export default function PageSection({ children, className }: Props) {
  return <section className={[styles.pageSection, className].filter(Boolean).join(" ")}>{children}</section>;
}
