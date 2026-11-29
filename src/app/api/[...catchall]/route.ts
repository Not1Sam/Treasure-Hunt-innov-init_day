import { NextResponse } from "next/server";

function deny() {
  return NextResponse.json(
    {
      error: "Forbidden endpoint or method. All unauthorized requests are logged and rejected.",
    },
    { status: 403 }
  );
}

export async function GET() {
  return deny();
}
export async function POST() {
  return deny();
}
export async function PUT() {
  return deny();
}
export async function DELETE() {
  return deny();
}
export async function PATCH() {
  return deny();
}
export async function OPTIONS() {
  return deny();
}
