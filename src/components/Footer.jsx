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
} from "react-icons/fa6";
import Logo from "../assets/Logo3D.png";
import FssaiLicense from "../certificates/EATPURFssaiLicense.pdf";
import PolicyModal from "./PolicyModal";

export default function Footer() {
  return (
    <footer className="bg-eatpur-white-warm pt-16 pb-8 z-10 relative mt-auto">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
        {/* Column 1: Brand */}
        <div className="space-y-6">
          <Link to="/" className="flex flex-col">
            <img
              src={Logo}
              alt="Eatpur Naturals Logo"
              className="w-24 md:w-30 lg:w-36 h-auto transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            />
            <span className="text-[9px] tracking-[0.25em] text-eatpur-text-light uppercase mt-1">
              PURE & WHOLESOME
            </span>
          </Link>
          <p className="text-eatpur-text leading-relaxed text-sm pr-4">
            Fuel your body naturally with our premium millet-based products.
            Ancient grains for modern nutrition.
          </p>
          <div className="flex gap-3">
            <a
              href="https://www.instagram.com/eatpurnaturals?igsh=bXI2dzE2b245NXk0"
              className="w-9 h-9 rounded-full border border-eatpur-green-dark/20 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
            >
              <FaInstagram size={16} />
            </a>
            <a
              href="https://www.facebook.com/share/172ssGW4HB/"
              className="w-9 h-9 rounded-full border border-eatpur-green-dark/20 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
            >
              <FaFacebook size={16} />
            </a>
            <a
              href="https://x.com/eatpurnaturals"
              className="w-9 h-9 rounded-full border border-eatpur-green-dark/20 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
            >
              <FaTwitter size={16} />
            </a>
            <a
              href="https://www.youtube.com/@EatpurNaturals"
              className="w-9 h-9 rounded-full border border-eatpur-green-dark/20 flex items-center justify-center text-eatpur-green-dark hover:bg-eatpur-green-dark hover:text-white transition-all duration-300"
            >
              <FaYoutube size={16} />
            </a>
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div>
          <h4 className="text-eatpur-dark font-display font-bold text-lg mb-6 tracking-wide">
            Quick Links
          </h4>
          <ul className="space-y-3">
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

        {/* Column 3: Categories */}
        <div>
          <h4 className="text-eatpur-dark font-display font-bold text-lg mb-6 tracking-wide">
            Categories
          </h4>
          <ul className="space-y-3">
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
            <li>
              {/* <Link
                to="/products?category=raw-flour"
                className="text-eatpur-text hover:text-eatpur-green-dark transition-colors text-sm"
              >
                Raw Flour
              </Link> */}
            </li>
          </ul>
        </div>

        {/* Column 4: Contact Us */}
        <div>
          <h4 className="text-eatpur-dark font-display font-bold text-lg mb-6 tracking-wide">
            Contact Us
          </h4>
          <ul className="space-y-4">
            <li className="flex items-center gap-3">
              <span className="text-eatpur-text text-sm">
                Eatpur Naturals LLP
              </span>
            </li>
            <li className="flex items-start gap-3">
              <FaLocationDot
                className="text-eatpur-green-dark mt-1"
                size={14}
              />
              <span className="text-eatpur-text text-sm">
                5/77 Vikas Nagar Lucknow -226022, UP
              </span>
            </li>
            <li className="flex items-center gap-3">
              <FaReceipt className="text-eatpur-green-dark" size={14} />
              <span className="text-eatpur-text text-sm">
                GST No. 09AAMFE9616Q1ZH
              </span>
            </li>
            <li className="flex items-center gap-3">
              <FaPhone className="text-eatpur-green-dark" size={14} />
              <span className="text-eatpur-text text-sm">+91 90440 48080</span>
            </li>
            <li className="flex items-center gap-3">
              <FaEnvelope className="text-eatpur-green-dark" size={14} />
              <span className="text-eatpur-text text-sm">
                {/* eatpurnaturals@gmail.com */}
                contact@eatpur.in
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Copyright & Links Row */}
      <div className="max-w-7xl mx-auto px-6 border-t border-black/5 pt-6 pb-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-eatpur-text-light">
        <p className="text-center md:text-left">
          © {new Date().getFullYear()} Eatpur Naturals LLP. All rights reserved.
        </p>
        <div className="flex flex-wrap justify-center md:justify-end gap-x-6 gap-y-3">
          <PolicyModal policyId={1}>
            <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
              Terms of Service
            </span>
          </PolicyModal>

          <PolicyModal policyId={5}>
            <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
              Privacy Policy
            </span>
          </PolicyModal>

          <PolicyModal policyId={3}>
            <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
              Refunds & Returns
            </span>
          </PolicyModal>

          <PolicyModal policyId={4}>
            <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
              Shipping Policy
            </span>
          </PolicyModal>

          <PolicyModal policyId={2}>
            <span className="hover:text-eatpur-green-dark transition-colors cursor-pointer">
              Health Disclaimer
            </span>
          </PolicyModal>
        </div>
      </div>

      {/* Separated Made with Love Row */}
      <div className="max-w-7xl mx-auto px-6 border-t border-black/5 pt-6 flex justify-center items-center text-xs text-eatpur-text-light">
        <p className="flex items-center gap-2">
          Powered by
          <span className="flex items-center gap-1 font-medium text-eatpur-text">
            TechnoHorizon
          </span>
          <br></br>
          <span>
            1st Floor, Shiva Plaza Engineering College Chauraha, Sector B,
            Jankipuram, Lucknow, Uttar Pradesh 226021
          </span>
        </p>
      </div>
    </footer>
  );
}
