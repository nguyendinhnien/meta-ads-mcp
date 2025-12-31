import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { ChevronDownIcon, BarChart3Icon, DatabaseIcon, PlayIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { AssetConfig } from "@/lib/types"
import Image from "next/image"

interface Ad {
  name: string;
  creative?: any;
}

interface Adset {
  saved_audience: any
  name: string;
  daily_budget: number;
  ads: Ad[];
}

interface Campaign {
  name: string;
  adsets: Adset[];
}

interface CampaignsPreviewProps {
  campaigns: Campaign[];
  assetsSelected?: AssetConfig[];
}

export function CampaignsPreview({ campaigns, assetsSelected }: CampaignsPreviewProps) {


  const campaignsDefault = [
    {
      name: "A|116||AND|IN|479|xxx|2025-04-11||BR||NewYear_Celebration_BR",
      adsets: [
        {
          name: "NY_Social_Cards_Family_BR",
          daily_budget: 81650,
          ads: [
            {
              name: "NY_Fireworks_Social",
              creative: {
                asset_code: "asset_fjfrlpnc3wwvums69btkfemb0",
                titles: [
                  "Celebre 2025 com Cacheta!",
                  "Ano Novo, Mãos Novas!",
                  "Diversão Garantida em 2025",
                  "Festa e Cartas no ZingPlay",
                  "Ouro Grátis de Ano Novo!"
                ],
                bodies: [
                  "Comece 2025 com o pé direito jogando a melhor Cacheta online do Brasil!",
                  "Chame os amigos para uma partida festiva sob os fogos de artifício!",
                  "Ganhe bônus diários e celebre o Ano Novo com muito ouro no ZingPlay!",
                  "A tradição da Cacheta agora com clima de festa. Baixe e jogue agora!",
                  "Seja o campeão das mesas neste 2025. A sorte está lançada!"
                ],
                zps_action: "create_creative",
                call_to_action: "INSTALL_MOBILE_APP",
                advantage_creative: []
              },
              zps_action: "create_ad"
            }
          ],
          zps_action: "create_adset",
          targeting: {},
          saved_audience: {
            id: "120213975333520705",
            name: "BR - Card Game",
            targeting: {},
            time_created: "2025-02-05T06:34:47+0000",
            active: 1
          }
        },
        {
          name: "NY_Competitive_Rewards_BR",
          daily_budget: 81650,
          ads: [
            {
              name: "NY_Garden_Rewards",
              creative: {
                asset_code: "asset_0l54jyl5ptd16wbryf24dwn19",
                titles: [
                  "Cultive Vitórias em 2025",
                  "Cacheta ZingPlay: Novo Ciclo",
                  "Evolua seu jogo este ano!",
                  "Prêmios Mágicos de Janeiro",
                  "Sua sorte floresce aqui!"
                ],
                bodies: [
                  "Em 2025, transforme cada jogada em uma vitória mágica na Cacheta!",
                  "Explore novos modos e ganhe recompensas exclusivas de Ano Novo.",
                  "O jardim da sorte está aberto! Venha bater o pif neste 2025.",
                  "Jogue contra os melhores e suba no ranking este ano. Comece agora!",
                  "Mais de 1 milhão de jogadores já estão celebrando. E você?"
                ],
                zps_action: "create_creative",
                call_to_action: "INSTALL_MOBILE_APP",
                advantage_creative: []
              },
              zps_action: "create_ad"
            }
          ],
          zps_action: "create_adset",
          targeting: {},
          saved_audience: {
            id: "120222261850800705",
            name: "BR - Football",
            targeting: {}
          }
        }
      ],
      zps_action: "create_campaign",
      country: {
        code: "BR"
      },
      storeAppInfo: {
        appCode: "app_zni7r768allzpntq35lvyrmzf",
        applicationId: "1455621764764715",
        storeUrl: "https://play.google.com/store/apps/details?id=gsn.game.cacheta",
        platform: "Android"
      },
      pageInfo: {
        pageCode: "page_abd7r768allzpntq35lvyrm42s",
        pageId: "105018931205853",
        instagramUserId: ""
      }
    },
    {
      name: "A|116||AND|IN|479|xxx|2025-04-11||BR||NewYear_NewFortune_BR",
      adsets: [
        {
          name: "NY_Jackpot_Enthusiasts_BR",
          daily_budget: 81650,
          ads: [
            {
              name: "NY_Treasure_Island",
              creative: {
                asset_code: "asset_r6bn7n8tle15nc7ntqt0yufbz",
                titles: [
                  "Ilha da Fortuna 2025",
                  "Baús de Ouro no Ano Novo",
                  "Cacheta com Bônus de 2025",
                  "Comece o Ano Milionário!",
                  "Presentes de Ano Novo Online"
                ],
                bodies: [
                  "Abra o baú de vitórias em 2025! A Cacheta mais amada do Brasil te espera.",
                  "Participe dos eventos de Ano Novo e acumule moedas para dominar as mesas!",
                  "Feliz 2025! Que sua mão venha cheia de trincas e sequências.",
                  "Aproveite os bônus VIP de janeiro e mostre quem manda na Cacheta.",
                  "Baixe grátis e receba seu presente de boas-vindas para o Ano Novo!"
                ],
                zps_action: "create_creative",
                call_to_action: "INSTALL_MOBILE_APP",
                advantage_creative: []
              },
              zps_action: "create_ad"
            }
          ],
          zps_action: "create_adset",
          targeting: {},
          saved_audience: {
            id: "23850743705990704",
            name: "Brazil | Football Interest",
            targeting: {},
            time_created: "2022-09-16T02:17:18+0000",
            active: 1
          }
        },
        {
          name: "NY_Casual_Gamers_Relax_BR",
          daily_budget: 81650,
          ads: [
            {
              name: "NY_Garden_Discovery",
              creative: {
                asset_code: "asset_m28xl40i6vlr11b812mn0b9tq",
                titles: [
                  "Descubra a Magia em 2025",
                  "Relaxe jogando Cacheta",
                  "Um Ano Novo de Diversão",
                  "O Jardim Secreto da Sorte",
                  "Novos Desafios, Mesma Paixão"
                ],
                bodies: [
                  "Relaxe nestas férias jogando uma partida rápida de Cacheta ZingPlay!",
                  "Descubra um mundo de cores e prêmios neste Ano Novo. Jogue agora!",
                  "O passatempo perfeito para 2025 está no seu celular. Baixe já!",
                  "Sinta a emoção de bater com 9 cartas em um cenário mágico!",
                  "Que seu 2025 seja repleto de flores e vitórias nas cartas!"
                ],
                zps_action: "create_creative",
                call_to_action: "INSTALL_MOBILE_APP",
                advantage_creative: []
              },
              zps_action: "create_ad"
            }
          ],
          zps_action: "create_adset",
          targeting: {},
          saved_audience: {
            id: "120213975333520705",
            name: "BR - Card Game",
            targeting: {},
            time_created: "2025-02-05T06:34:47+0000",
            active: 1
          }
        }
      ],
      zps_action: "create_campaign",
      country: {
        code: "BR"
      },
      storeAppInfo: {
        appCode: "app_zni7r768allzpntq35lvyrmzf",
        applicationId: "1455621764764715",
        storeUrl: "https://play.google.com/store/apps/details?id=gsn.game.cacheta",
        platform: "Android"
      },
      pageInfo: {
        pageCode: "page_abd7r768allzpntq35lvyr42s",
        pageId: "105018931205853",
        instagramUserId: ""
      }
    },
    {
      name: "A|116||AND|IN|479|xxx|2025-04-11||BR||NewYear_Tournament_BR",
      adsets: [
        {
          name: "NY_Hardcore_Players_BR",
          daily_budget: 81650,
          ads: [
            {
              name: "NY_Dynamic_Fireworks",
              creative: {
                asset_code: "asset_m28xl40i6vlr11b812mn0b9tq",
                titles: [
                  "Torneio de Ano Novo 2025",
                  "Desafio Cacheta 2025",
                  "Mostre sua Estratégia!",
                  "Mestres da Cacheta em Festa",
                  "Vença o Primeiro de 2025"
                ],
                bodies: [
                  "O primeiro grande torneio de 2025 começou! Você está pronto para vencer?",
                  "Encare jogadores reais e prove que você é o melhor da Cacheta no Brasil.",
                  "Não deixe a sorte decidir, use sua estratégia e domine 2025!",
                  "Fogos, festa e muita Cacheta! Entre nas mesas e ganhe o jackpot.",
                  "Sua jornada para o topo do ranking começa agora. Feliz Ano Novo!"
                ],
                zps_action: "create_creative",
                call_to_action: "INSTALL_MOBILE_APP",
                advantage_creative: []
              },
              zps_action: "create_ad"
            }
          ],
          zps_action: "create_adset",
          targeting: {},
          saved_audience: {
            id: "23850743705990704",
            name: "Brazil | Football Interest",
            targeting: {},
            time_created: "2022-09-16T02:17:18+0000",
            active: 1
          }
        },
        {
          name: "NY_Newbie_Welcome_BR",
          daily_budget: 81650,
          ads: [
            {
              name: "NY_Welcome_2025",
              creative: {
                asset_code: "asset_0l54jyl5ptd16wbryf24dwn19",
                titles: [
                  "Aprenda Cacheta em 2025",
                  "Fácil, Grátis e Divertido!",
                  "Seu novo hobby de 2025",
                  "Jogue Cacheta Online Grátis",
                  "ZingPlay deseja Feliz 2025"
                ],
                bodies: [
                  "Nunca jogou Cacheta? 2025 é o ano perfeito para aprender e ganhar!",
                  "Uma interface linda e prêmios diários. Venha para o ZingPlay!",
                  "Junte-se a milhares de brasileiros nesta celebração de Ano Novo.",
                  "O presente que não acaba: ouro grátis todos os dias em 2025!",
                  "Instale agora e comece o ano com o melhor jogo de cartas do Brasil."
                ],
                zps_action: "create_creative",
                call_to_action: "INSTALL_MOBILE_APP",
                advantage_creative: []
              },
              zps_action: "create_ad"
            }
          ],
          zps_action: "create_adset",
          targeting: {},
          saved_audience: {
            id: "120222261850800705",
            name: "BR - Football",
            targeting: {},
            time_created: "2025-05-04T15:06:23+0000",
            active: 1
          }
        }
      ],
      zps_action: "create_campaign",
      country: {
        code: "BR"
      },
      storeAppInfo: {
        appCode: "app_zni7r768allzpntq35lvyrmzf",
        applicationId: "1455621764764715",
        storeUrl: "https://play.google.com/store/apps/details?id=gsn.game.cacheta",
        platform: "Android"
      },
      pageInfo: {
        pageCode: "page_abd7r768allzpntq35lvyr42s",
        pageId: "105018931205853",
        instagramUserId: ""
      }
    }
  ];

  const displayCampaigns = campaigns && campaigns.length > 0 ? campaigns : (campaignsDefault as Campaign[]);

  return (
    <div className="w-full space-y-4">
      {displayCampaigns.map((campaign: Campaign, cIdx: number) => (
        <Card key={cIdx} className="overflow-hidden border-none shadow-none bg-transparent">
          <Collapsible defaultOpen={cIdx === 0}>
            <CardHeader className="p-0">
              <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-white dark:bg-white/5 border rounded-lg hover:bg-muted/50 transition-colors group">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="p-2 rounded-md bg-blue-500/10 text-blue-500">
                    <BarChart3Icon className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col items-start overflow-hidden">
                    <CardTitle className="text-sm font-semibold truncate max-w-75 md:max-w-md">
                      {campaign.name}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-[10px] h-5">Campaign</Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {campaign.adsets?.length || 0} Adsets
                      </span>
                      <span className="text-[10px] text-muted-foreground">•</span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        Total: ${(campaign.adsets?.reduce((sum, adset) => sum + (adset.daily_budget || 0), 0) / 100)?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
                <ChevronDownIcon className="w-4 h-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </CollapsibleTrigger>
            </CardHeader>
            <CollapsibleContent className="pt-2">
              <div className="pl-6 space-y-3 border-l-2 border-muted/30 ml-6 mt-1">
                {campaign.adsets?.map((adset: Adset, aIdx: number) => (
                  <Collapsible key={aIdx} defaultOpen={aIdx === 0}>
                    <div className="flex flex-col gap-2">
                      <CollapsibleTrigger className="flex items-center justify-between w-full p-3 bg-white dark:bg-white/5 border rounded-lg hover:bg-muted/50 transition-colors group/adset">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="p-1.5 rounded-md bg-green-500/10 text-green-500">
                            <DatabaseIcon className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex flex-col items-start overflow-hidden">
                            <span className="text-xs font-medium truncate max-w-62.5 md:max-w-sm">
                              {adset.name} ({adset?.saved_audience?.name})
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Badge variant="outline" className="text-[9px] h-4 px-1">Adset</Badge>
                              <span className="text-[10px] font-mono text-muted-foreground">
                                ${(adset.daily_budget / 100)?.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ChevronDownIcon className="w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]/adset:rotate-180" />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="pl-5 space-y-2 border-l-2 border-muted/20 ml-5 mt-1">
                          {adset.ads?.map((ad: Ad, adIdx: number) => {
                            const asset = assetsSelected?.find(a => a.assetCode === ad.creative?.asset_code)
                            const imgUrl = asset?.videoThumbnailPathFull || asset?.thumbPathFull || null;
                            return (
                              <Collapsible key={adIdx}>
                                <div className="flex flex-col gap-1">
                                  <CollapsibleTrigger className="flex items-center justify-between w-full p-2.5 bg-white dark:bg-white/5 border rounded-lg hover:bg-muted/50 transition-colors group/ad">
                                    <div className="flex items-center gap-3 overflow-hidden">
                                      {imgUrl ? (
                                        <div className="w-8 h-8 rounded overflow-hidden border bg-muted shrink-0 relative">
                                          <Image
                                            src={imgUrl}
                                            alt={ad.name}
                                            fill
                                            className="object-cover"
                                            unoptimized
                                          />
                                        </div>
                                      ) : (
                                        <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-500">
                                          <PlayIcon className="w-3 h-3" />
                                        </div>
                                      )}
                                      <div className="flex flex-col items-start overflow-hidden">
                                        <span className="text-[11px] font-medium truncate max-w-50 md:max-w-xs">
                                          {ad.name}
                                        </span>
                                        <div className="flex items-center gap-1">
                                          <Badge variant="outline" className="text-[8px] h-3.5 px-1 mt-0.5">Ad</Badge>
                                          {asset?.videoThumbnailPathFull && <Badge variant="outline" className="text-[8px] h-3.5 px-1 mt-0.5">Video</Badge>}
                                        </div>
                                      </div>
                                    </div>
                                    <ChevronDownIcon className="w-3 h-3 text-muted-foreground transition-transform duration-200 group-data-[state=open]/ad:rotate-180" />
                                  </CollapsibleTrigger>
                                  <CollapsibleContent>
                                    <div className="pl-4 pr-2 py-2 space-y-3 bg-muted/20 rounded-lg border border-dashed mt-1">
                                      {ad.creative?.titles && ad.creative.titles.length > 0 && (
                                        <div className="space-y-1">
                                          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Titles</span>
                                          <div className="space-y-1">
                                            {ad.creative.titles.map((title: string, tIdx: number) => (
                                              <div key={tIdx} className="text-[11px] p-1.5 bg-white dark:bg-white/5 rounded border border-muted/50">
                                                {title}
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                      {ad.creative?.bodies && ad.creative.bodies.length > 0 && (
                                        <div className="space-y-1">
                                          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Bodies</span>
                                          <div className="space-y-1">
                                            {ad.creative.bodies.map((body: string, bIdx: number) => (
                                              <div key={bIdx} className="text-[11px] p-1.5 bg-white dark:bg-white/5 rounded border border-muted/50 leading-relaxed">
                                                {body}
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </CollapsibleContent>
                                </div>
                              </Collapsible>
                            )
                          })}
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      ))}
    </div>
  );
}
