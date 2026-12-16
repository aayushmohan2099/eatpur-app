import React from "react";
import { Link } from "react-router-dom";
import {
  FaInstagram,
  FaFacebook,
  FaTwitter,
  FaYoutube,
  FaLocationDot,
  FaPhone,
  FaEnvelope,
  FaReceipt,
  FaLeaf,
} from "react-icons/fa6";
import Logo from "../assets/Logo3D.webp";
import PolicyModal from "./PolicyModal";

// Certificates PDFs
import FssaiLicense from "../certificates/Fassi.pdf";
import MSMECertificate from "../certificates/EATPUR _ Udyam Registration Certificate.pdf";
import IsoCertificate from "../certificates/ISO Certificate-EATPUR NATURALS LLP (2).pdf";
import StartupMOU from "../certificates/Startup certificate.pdf";
import NutriDoc from "../certificates/EATPUR NATURALS LLP MoU with Nutrihub,ICAR-IIMR soft copy_signed (1).pdf";

// Certification Logos
import FssaiLogo from "../assets/Img/fssailogo.webp";
import StartupIndiaLogo from "../assets/Img/startupindlogo.webp";
import NutrihubLogo from "../assets/Img/nutrihublogo.webp";
import MSMELogo from "../assets/Img/MSME_Logo_India.webp";
import IsoLogoo from "../assets/Img/IsoLogoo.webp";

const CERTIFICATIONS = [
  {
    title: "FSSAI",
    subtitle: "FSSAI License",
    logo: FssaiLogo,
    pdf: FssaiLicense,
  },
  {
    title: "STARTUP INDIA",
    subtitle: "Recognized Startup",
    logo: StartupIndiaLogo,
    pdf: StartupMOU,
  },
  {
    title: "NUTRIHUB",
    subtitle: "Incubated Partner",
    logo: NutrihubLogo,
    pdf: NutriDoc,
  },
  {
    title: "MSME INDIA",
    subtitle: "Registered MSME",
    logo: MSMELogo,
    pdf: MSMECertificate,
  },
  {
    title: "ISO CERTIFIED",
    subtitle: "Certified Quality",
    logo: IsoLogoo,
    pdf: IsoCertificate,
  },
];

export default function Footer() {
  return (
    <footer className="bg-eatpur-white-warm z-10 relative mt-auto">
      {/* Top Certification Strip */}
      <div className="bg-eatpur-white-warm border-b border-black/5 py-6 md:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Heading with Lines & Leaf Icons */}
          <div className="flex items-center justify-center gap-2 sm:gap-4 mb-5 md:mb-6">
            <span className="h-px bg-black/10 flex-1 max-w-[60px] sm:max-w-[220px]" />
            <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold tracking-[0.12em] sm:tracking-[0.18em] text-[#2B2A27] uppercase whitespace-nowrap">
              <FaLeaf className="text-[#5A7D32] shrink-0" size={12} />
              <span>CERTIFIED • RECOGNIZED • TRUSTED</span>
              <FaLeaf className="text-[#5A7D32] shrink-0" size={12} />
            </div>
            <span className="h-px bg-black/10 flex-1 max-w-[60px] sm:max-w-[220px]" />
          </div>

          {/* 5 Certification Cards (2-col on mobile, 5-col on desktop) */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
            {CERTIFICATIONS.map((item, index) => (
              <a
                key={item.title}
                href={item.pdf}
                target="_blank"
                rel="noopener noreferrer"
                title={`View ${item.subtitle}`}
                className={`bg-white rounded-xl px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center gap-2.5 sm:gap-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.05)] border border-black/[0.04] hover:shadow-[0_6px_18px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 transition-all duration-200 ${
                  index === 4
                    ? "col-span-2 max-w-[210px] w-full mx-auto md:col-span-1 md:max-w-none"
                    : ""
                }`}
              >
                <img
                  src={item.logo}
                  alt={item.title}
                  className="h-8 w-9 sm:h-10 sm:w-12 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs font-bold text-[#2B2A27] tracking-wide truncate">
                    {item.title}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-eatpur-text-light leading-snug truncate">
                    {item.subtitle}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="pt-10 md:pt-14 pb-8">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 lg:gap-12 mb-10 md:mb-12">
          {/* Column 1: Brand (Full width on mobile) */}
          <div className="col-span-2 lg:col-span-1 space-y-4 md:space-y-6">
            <Link to="/" className="flex flex-col">
              <img
                src={Logo}
                alt="Eatpur Naturals Logo"
                className="w-28 md:w-32 lg:w-36 h-auto transition-transform duration-500 ease-out hover:scale-[1.02]"
              />
              <span className="text-[9px] tracking-[0.25em] text-eatpur-text-light uppercase mt-1">
                PURE & WHOLESOME
              </span>
            </Link>
            <p className="text-eatpur-text leading-relaxed text-sm pr-2 md:pr-4">
              Fuel your body naturally with our premium millet-based products.
              Ancient grains for modern nutrition.
            </p>
            <div className="flex gap-3">
              <a
                href="https://www.instagram.com/eatpurnaturals?igsh=bXI2dzE2b245NXk0"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full border border-eatpur-green-dark/30 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
              >
                <FaInstagram size={16} />
              </a>
              <a
                href="https://www.facebook.com/share/172ssGW4HB/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full border border-eatpur-green-dark/30 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
              >
                <FaFacebook size={16} />
              </a>
              <a
                href="https://x.com/eatpurnaturals"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full border border-eatpur-green-dark/30 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
              >
                <FaTwitter size={16} />
              </a>
              <a
                href="https://www.youtube.com/@EatpurNaturals"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full border border-eatpur-green-dark/30 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
              >
                <FaYoutube size={16} />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links (Left half on mobile) */}
          <div className="col-span-1">
            <h4 className="text-eatpur-dark font-display font-bold text-base md:text-lg mb-4 md:mb-6 tracking-wide">
              Quick Links
            </h4>
            <ul className="space-y-2.5 md:space-y-3">
              <li>
                <Link
                  to="/products"
                  className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
                >
                  Products
                </Link>
              </li>
              <li>
                <Link
                  to="/blogs"
                  className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
                >
                  Blog
                </Link>
              </li>
              <li>
                <Link
                  to="/recipes"
                  className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
                >
                  Recipes
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Categories (Right half on mobile) */}
          <div className="col-span-1">
            <h4 className="text-eatpur-dark font-display font-bold text-base md:text-lg mb-4 md:mb-6 tracking-wide">
              Categories
            </h4>
            <ul className="space-y-2.5 md:space-y-3">
              <li>
                <Link
                  to="/products?category=ready-to-eat"
                  className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
                >
                  Ready to Eat
                </Link>
              </li>
              <li>
                <Link
                  to="/products?category=ready-to-cook"
                  className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
                >
                  Ready to Cook
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact Us (Full width on mobile) */}
          <div className="col-span-2 lg:col-span-1">
            <h4 className="text-eatpur-dark font-display font-bold text-base md:text-lg mb-4 md:mb-6 tracking-wide">
              Contact Us
            </h4>
            <ul className="space-y-3 md:space-y-4">
              <li className="flex items-center gap-3">
                <span className="text-eatpur-text font-medium text-sm">
                  Eatpur Naturals LLP
                </span>
              </li>
              <li className="flex items-start gap-3">
                <FaLocationDot
                  className="text-eatpur-green-dark mt-1 shrink-0"
                  size={14}
                />
                <span className="text-eatpur-text text-sm">
                  5/77 Vikas Nagar Lucknow -226022, UP
                </span>
              </li>
              <li className="flex items-center gap-3">
                <FaReceipt
                  className="text-eatpur-green-dark shrink-0"
                  size={14}
                />
                <span className="text-eatpur-text text-sm">
                  GST No. 09AAMFE9616Q1ZH
                </span>
              </li>
              <li className="flex items-center gap-3">
                <FaPhone
                  className="text-eatpur-green-dark shrink-0"
                  size={14}
                />
                <span className="text-eatpur-text text-sm">
                  +91 90440 48080
                </span>
              </li>
              <li className="flex items-center gap-3">
                <FaEnvelope
                  className="text-eatpur-green-dark shrink-0"
                  size={14}
                />
                <span className="text-eatpur-text text-sm">
                  contact@eatpur.in
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright & Policy Links Row */}
        <div className="max-w-7xl mx-auto px-5 sm:px-6 border-t border-black/10 pt-6 pb-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-eatpur-text-light">
          <p className="text-center md:text-left">
            © {new Date().getFullYear()} Eatpur Naturals LLP. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-2.5 sm:gap-x-3 gap-y-2">
            <PolicyModal policyId={1}>
              <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
                Terms of Service
              </span>
            </PolicyModal>
            <span className="opacity-40">•</span>
            <PolicyModal policyId={5}>
              <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
                Privacy Policy
              </span>
            </PolicyModal>
            <span className="opacity-40">•</span>
            <PolicyModal policyId={3}>
              <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
                Refunds & Returns
              </span>
            </PolicyModal>
            <span className="opacity-40">•</span>
            <PolicyModal policyId={4}>
              <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
                Shipping Policy
              </span>
            </PolicyModal>
            <span className="opacity-40">•</span>
            <PolicyModal policyId={2}>
              <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
                Health Disclaimer
              </span>
            </PolicyModal>
          </div>
        </div>

        {/* Powered By Row */}
        <div className="max-w-7xl mx-auto px-5 sm:px-6 border-t border-black/5 pt-5 flex justify-center items-center text-[11px] sm:text-xs text-eatpur-text-light text-center leading-relaxed">
          <p className="flex flex-wrap justify-center items-center gap-x-2 gap-y-1">
            <span>Powered by</span>
            <span className="font-medium text-eatpur-text">TechnoHorizon</span>
            <span className="hidden sm:inline opacity-40">|</span>
            <span>
              1st Floor, Shiva Plaza Engineering College Chauraha, Sector B,
              Jankipuram, Lucknow, Uttar Pradesh 226021
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}