import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClockIcon, UserIcon } from "lucide-react";
import { useRole } from "../../contexts/BudgetManageContext";
import { ApprovalActions } from "./ApprovalActions";

export interface PendingRequest {
  id: string;
  appName: string;
  channel: string;
  platform: string;
  marketingCost: number;
  forecastedRevenue: number;
  installs: number;
  cpi: number;
  mktGross: number;
  rationales: string;
  submittedBy: string;
  submittedAt: string;
  status: "pending_finance" | "pending_ceo" | "approved" | "rejected" | "changes_requested";
}

// Demo data for pending requests
const pendingRequests: PendingRequest[] = [
  {
    id: "1",
    appName: "Puzzle Quest",
    channel: "Facebook",
    platform: "iOS",
    marketingCost: 25000,
    forecastedRevenue: 75000,
    installs: 20000,
    cpi: 1.25,
    mktGross: 33.3,
    rationales: "Expanding user acquisition for holiday season. Expected ROAS of 3x based on historical data.",
    submittedBy: "John PM",
    submittedAt: "2025-01-15 09:30",
    status: "pending_finance",
  },
  {
    id: "2",
    appName: "Dragon Strike",
    channel: "Google",
    platform: "Android",
    marketingCost: 18000,
    forecastedRevenue: 50000,
    installs: 15000,
    cpi: 1.20,
    mktGross: 36.0,
    rationales: "New game launch campaign. Aggressive user acquisition to build initial player base.",
    submittedBy: "Sarah PM",
    submittedAt: "2025-01-15 10:15",
    status: "pending_finance",
  },
  {
    id: "3",
    appName: "Farm Heroes",
    channel: "Facebook",
    platform: "Android",
    marketingCost: 12000,
    forecastedRevenue: 40000,
    installs: 10000,
    cpi: 1.20,
    mktGross: 30.0,
    rationales: "Maintaining steady growth for mature title.",
    submittedBy: "John PM",
    submittedAt: "2025-01-14 14:00",
    status: "pending_ceo",
  },
];

export const PendingApprovalsList = () => {
  const { role } = useRole();

  // Filter requests based on role
  const filteredRequests = pendingRequests.filter((req) => {
    if (role === "finance") {
      return req.status === "pending_finance";
    }
    if (role === "ceo") {
      return req.status === "pending_ceo" || req.status === "pending_finance";
    }
    return false;
  });

  if (filteredRequests.length === 0) {
    return (
      <Card className="border shadow-sm">
        <CardContent className="py-12 text-center">
          <ClockIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-1">No Pending Approvals</h3>
          <p className="text-muted-foreground">All requests have been processed.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border shadow-sm">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg">
            <ClockIcon className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <CardTitle className="text-lg">Pending Approvals</CardTitle>
            <CardDescription>
              {role === "finance"
                ? "Review and approve budget requests from PMs"
                : "Review requests approved by Finance or requiring CEO decision"}
            </CardDescription>
          </div>
          <Badge variant="secondary" className="ml-auto">
            {filteredRequests.length} pending
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>AppName</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Platform</TableHead>
              <TableHead className="text-right">Marketing Cost</TableHead>
              <TableHead className="text-right">CPI</TableHead>
              <TableHead>Submitted By</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRequests.map((request) => (
              <TableRow key={request.id} className="hover:bg-slate-50/50">
                <TableCell className="font-medium">{request.appName}</TableCell>
                <TableCell>{request.channel}</TableCell>
                <TableCell>{request.platform}</TableCell>
                <TableCell className="text-right font-mono">
                  ${(request.marketingCost / 1000).toFixed(0)}K
                </TableCell>
                <TableCell className="text-right font-mono">${request.cpi.toFixed(2)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{request.submittedBy}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={request.status === "pending_ceo" ? "outline" : "secondary"}
                    className="text-xs"
                  >
                    {request.status === "pending_finance" ? "Pending Finance" : "Pending CEO"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <ApprovalActions
                    itemName={request.appName}
                    showRequestChanges={role === "finance"}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
