import { supabaseAdmin } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { createListingSchema } from "@/lib/validations";
import { Prisma } from "@prisma/client";

// GET /api/listings — Browse listings with filters
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const category = searchParams.get("category");
    const location = searchParams.get("location");
    const search = searchParams.get("search");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const sort = searchParams.get("sort") || "newest";
    const promoted = searchParams.get("promoted");
    const includeMine = searchParams.get("includeMine") === "true";
    const payload = getUserFromRequest(req);

    const where: Prisma.ListingWhereInput = {
      OR: includeMine && payload
        ? [{ status: "ACTIVE" }, { sellerId: payload.userId }]
        : [{ status: "ACTIVE" }],
    };

    if (category) where.category = category;
    if (location) where.location = location;
    if (promoted === "true") where.isPromoted = true;

    if (search) {
      where.AND = [{
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }];
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    let orderBy: Prisma.ListingOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "price_low") orderBy = { price: "asc" };
    if (sort === "price_high") orderBy = { price: "desc" };
    if (sort === "popular") orderBy = { views: "desc" };

    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        orderBy: [
          { isPromoted: "desc" }, // Promoted listings first
          orderBy,
        ],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          seller: {
            select: {
              id: true,
              name: true,
              avatar: true,
              phone: true,
              isVerified: true,
              rating: true,
              totalRatings: true,
            },
          },
          savedBy: payload
            ? {
                where: { userId: payload.userId },
                select: { id: true },
              }
            : false,
        },
      }),
      prisma.listing.count({ where }),
    ]);

    const sellerIds = [...new Set(listings.map(listing => listing.sellerId))];
    const { data: approvals } = sellerIds.length
      ? await supabaseAdmin.from("business_verifications").select("user_id")
          .eq("status", "APPROVED").in("user_id", sellerIds)
      : { data: [] };
    const approved = new Set(approvals?.map(row => row.user_id));

    const normalizedListings = listings.map((listing: any) => {
      const { savedBy, ...rest } = listing;
      const images = Array.isArray(rest.images)
        ? rest.images.filter(
            (image: unknown) =>
              typeof image === "string" && image.startsWith("https://")
          )
        : [];
      return {
        ...rest,
        images,
        seller: { ...rest.seller, businessVerified: approved.has(rest.sellerId) },
        isSaved: Array.isArray(savedBy) && savedBy.length > 0,
      };
    });

    return NextResponse.json({
      listings: normalizedListings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get listings error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/listings — Create a new listing
export async function POST(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validated = createListingSchema.parse(body);

    const listing = await prisma.listing.create({
      data: {
        ...validated,
        sellerId: payload.userId,
        status: "PENDING",
      },
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            avatar: true,
            phone: true,
            isVerified: true,
          },
        },
      },
    });

    try {
      await prisma.notification.create({
        data: {
          userId: payload.userId,
          title: "Listing submitted",
          body: `${listing.title} has been sent to admin for review.`,
          type: "listing",
          data: { listingId: listing.id, status: "PENDING" },
        },
      });
    } catch (error) {
      console.error("Listing submitted notification failed:", error);
    }

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }
    console.error("Create listing error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
