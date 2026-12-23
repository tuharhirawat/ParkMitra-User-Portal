import {
  Clock3,
  CheckCircle2,
  CircleX,
  type LucideIcon,
} from "lucide-react";
import { ListingStatus } from "@/types/hostSpaceListings";

export const HOST_SPACES_SUMMARY_DASHBOARD_PAGE_SIZE = 10;

export const STATUS_CARDS: {
  status: ListingStatus;
  title: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
  hoverClassName: string;
}[] = [
  {
    status: "pending",
    title: "Pending",
    description: "Awaiting admin review",
    icon: Clock3,
    iconClassName: "text-warning",
    hoverClassName: "hover:border-warning-border",
  },
  {
    status: "approved",
    title: "Approved",
    description: "Approved listings",
    icon: CheckCircle2,
    iconClassName: "text-success",
    hoverClassName: "hover:border-success-border",
  },
  {
    status: "rejected",
    title: "Rejected",
    description: "Needs correction",
    icon: CircleX,
    iconClassName: "text-danger",
    hoverClassName: "hover:border-danger-border",
  },
];