import {describe,expect,it} from "vitest";
import {catalogAuthorLinks,githubDestination,preferredCatalogSocial,safePublicHttps} from "./catalog-author-links";

describe("catalog author navigation",()=>{
 it("keeps author links on the site and prefers the canonical internal username",()=>{
  expect(catalogAuthorLinks("Anna de Sá","/perfil/anna")).toMatchObject({profile:"/perfil/anna"});
  expect(catalogAuthorLinks("Anna de Sá","https://instagram.com/anna").profile).toBe("/perfil/anna-de-sa");
  expect(catalogAuthorLinks("","//foreign.example").profile).toBeUndefined();
  expect(catalogAuthorLinks("","/perfil/me").profile).toBeUndefined();
 });
 it("keeps the original GitHub fallback separate from author navigation",()=>{
  const urls=catalogAuthorLinks("Anna","/perfil/anna","https://github.com/anna/roblox");
  expect(urls.profile).toBe("/perfil/anna");
  expect(urls.destination).toBe("/api/v1/community/profiles/anna?section=catalog-link&fallback=https%3A%2F%2Fgithub.com%2Fanna%2Froblox");
  expect(githubDestination("https://github.com.example/path")).toBeUndefined();
 });
 it("uses the first valid public hyperlink without turning invalid values into redirects",()=>{
  expect(preferredCatalogSocial([{url:"javascript:void(0)"},{url:"https://example.org/author"},{url:"https://youtube.com/@author"}])).toBe("https://example.org/author");
  expect(preferredCatalogSocial([{url:"https://youtube.com/@author"},{url:"https://example.org/author"}])).toBe("https://youtube.com/@author");
  for(const input of ["/path","//example.org","https://user:pass@example.org/","https://valid.example\\other","https://bad.example/\n"])expect(safePublicHttps(input)).toBeUndefined();
  expect(preferredCatalogSocial([])).toBeUndefined();
 });
});
