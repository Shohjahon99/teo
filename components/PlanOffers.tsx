"use client";

import { useId, useState } from "react";
import PayForm from "./PayForm";
import PriceTag from "./PriceTag";

export interface Offer {
  product: "doc" | "expert";
  title: string;
  text: string;
  price: number;
  old?: number;
}

/** Tarif tanlash va to'lash. */
export default function PlanOffers({ planId, offers }: { planId: string; offers: Offer[] }) {
  const [chosen, setChosen] = useState(offers[0].product);
  // Sahifada bir nechta to'lov oynasi bo'lishi mumkin: guruh nomi takrorlanmasin.
  const group = useId();
  const offer = offers.find((item) => item.product === chosen) ?? offers[0];
  const body = (item: Offer) => (
    <span className="block">
      <span className="block font-semibold">{item.title}</span>
      <span className="my-1 block text-sm leading-relaxed text-muted">{item.text}</span>
      <PriceTag now={item.price} old={item.old} />
    </span>
  );
  return (
    <>
      {offers.length > 1 ? (
        <fieldset className="mt-4 grid gap-3">
          <legend className="sr-only">Tarifni tanlang</legend>
          {offers.map((item) => (
            <label
              key={item.product}
              className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${
                offer.product === item.product ? "border-brand bg-surface" : "border-line"
              }`}
            >
              <input
                type="radio"
                name={group}
                className="mt-1"
                checked={offer.product === item.product}
                onChange={() => setChosen(item.product)}
              />
              {body(item)}
            </label>
          ))}
        </fieldset>
      ) : (
        <div className="mt-3">{body(offer)}</div>
      )}
      <PayForm key={offer.product} planId={planId} product={offer.product} price={offer.price} />
    </>
  );
}
