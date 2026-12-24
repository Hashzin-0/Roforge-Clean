import {NextRequest} from "next/server";
import {handleWishlist} from "@/lib/server/resource-wishlist-api";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(req:NextRequest){return handleWishlist(req);}
export async function PUT(req:NextRequest){return handleWishlist(req);}
export async function DELETE(req:NextRequest){return handleWishlist(req);}
