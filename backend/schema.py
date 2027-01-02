from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Site(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    lat: float = Field(ge=6, le=38)
    lon: float = Field(ge=68, le=98)


class Inputs(Site):
    area: float = Field(ge=1, le=10000)
    usage: float = Field(gt=0, le=1000000)
    mode: Literal["kwh", "bill"] = "kwh"
    provider: str = Field(default="TNPDCL", min_length=1, max_length=80)
    property: Literal["Residential", "Commercial", "Housing society"] = "Residential"
    slabs: bool = False
    metering: Literal["custom", "net", "feed_in"] = "custom"
    sanctioned_load: float = Field(0, ge=0, le=999)
    subsidy: bool = False
    tn_subsidy: bool = False
    special_category: bool = False
    society_homes: int = Field(0, ge=0, le=100000)
    resident_kw: float = Field(0, ge=0, le=1e7)
    scheme_loan: bool = False
    budget: float = Field(0, ge=0, le=1e8)
    tariff: float = Field(8, ge=0.1, le=100)
    export: float = Field(0, ge=0, le=100)
    self_use: float = Field(70, ge=0, le=100)
    cost: float = Field(60000, ge=1000, le=500000)
    upkeep: float = Field(600, ge=0, le=10000)
    inverter: float = Field(8000, ge=0, le=100000)
    growth: float = Field(3, ge=0, le=20)
    discount: float = Field(8, ge=0, le=30)
    degradation: float = Field(0.5, ge=0, le=5)
    loan: float = Field(0, ge=0, le=90)
    interest: float = Field(9, ge=0, le=40)
    term: int = Field(5, ge=1, le=25)
    tilt: float = Field(15, ge=0, le=90)
    azimuth: float = Field(180, ge=0, le=360)
    shade: float = Field(5, ge=0, le=95)
    water: Literal["Available", "Limited", "Unavailable"] = "Available"
    hardness: Literal["Unknown", "Hard", "Soft"] = "Unknown"
    water_cost: float = Field(100, ge=0, le=50000)
    cleaning: float = Field(200, ge=0, le=50000)
    rain_threshold: float = Field(5, ge=0.1, le=100)
    sprinkler: float = Field(12000, ge=0, le=500000)
    construction: bool = False
    traffic: bool = False
    approved: bool = False
    carbon: float = Field(0.7, ge=0, le=2)

    @model_validator(mode="after")
    def tariff_matches(self):
        society = self.property == "Housing society"
        if society and (self.slabs or self.metering != "custom"):
            raise ValueError("Enter the housing society's common meter rates")
        if society and self.subsidy and not self.society_homes:
            raise ValueError("Enter the number of homes for common facilities")
        if not society and (self.society_homes or self.resident_kw):
            raise ValueError("Shared facility limits apply only to housing societies")
        if self.special_category and (self.provider == "TNPDCL" or not self.subsidy):
            raise ValueError("Special category assistance requires a qualifying region")
        if self.scheme_loan and (
            not self.subsidy or self.property != "Residential" or self.loan
        ):
            raise ValueError("Select one loan plan for an eligible household")
        if self.property == "Commercial" and (self.metering == "net" or self.subsidy):
            raise ValueError(
                "Domestic net metering and household support require a home"
            )
        if (self.slabs or self.metering != "custom") and self.provider != "TNPDCL":
            raise ValueError("Tamil Nadu tariffs and settlement require TNPDCL")
        if self.tn_subsidy and (not self.subsidy or self.metering != "net"):
            raise ValueError(
                "State support requires central assistance and domestic net metering"
            )
        return self


class Quote(BaseModel):
    kw: float = Field(gt=0, le=100)
    total: float = Field(gt=0, le=1e8)
    maintenance: float = Field(ge=0, le=1e7)


class Comparison(BaseModel):
    profile: Inputs
    quotes: tuple[Quote, Quote]
