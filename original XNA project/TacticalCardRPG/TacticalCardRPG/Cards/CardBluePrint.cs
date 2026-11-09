using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.Cards;
using GameManagement;
using CardDataTypes;
using TacticalCardRPG;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework;

namespace CardBluePrints
{
    public class CardGraphicDictionary
    {
        public static Texture2D GetCardTexture(string name, bool tryGetFemale = false)
        {
            if (!textures.ContainsKey(name + (tryGetFemale ? "_female" : "")))
            {
                try
                {
                    textures[name + (tryGetFemale ? "_female" : "")] = RenderCard(name, tryGetFemale);
                }
                catch
                {
                    if (tryGetFemale)
                    {
                        textures[name + (tryGetFemale ? "_female" : "")] = GetCardTexture(name);
                        return GetCardTexture(name);
                    }
                    return null;
                }
            }
            return textures[name + (tryGetFemale ? "_female" : "")];
        }
        static Dictionary<string, Texture2D> textures = new Dictionary<string,Texture2D>();
        private static Texture2D RenderCard(string name, bool tryGetFemale = false)
        {
            //Effect hq2x = GameEnvironment.ResourceManager.getResource<Effect>("Effects/hq2x");
            //hq2x.Parameters["Viewport"].SetValue(new Vector2(128, 128));
            Texture2D sprite = GameEnvironment.ResourceManager.getResource<Texture2D>("Cards/" + name + (tryGetFemale ? "_female" : ""));
            SpriteBatch s = new SpriteBatch(GameEnvironment.GetStaticGraphicsDevice);
            RenderTarget2D tex = new RenderTarget2D(GameEnvironment.GetStaticGraphicsDevice, 128, 128, false, SurfaceFormat.Color, DepthFormat.None, 0, RenderTargetUsage.DiscardContents);

            s.GraphicsDevice.SetRenderTarget(tex);
            s.GraphicsDevice.Clear(Color.Transparent);
            s.Begin(SpriteSortMode.Immediate, BlendState.NonPremultiplied, SamplerState.PointWrap, DepthStencilState.None, RasterizerState.CullNone);
            //hq2x.Parameters["TextureSize"].SetValue(new Vector2(128, 128));
            s.Draw(bgGet(CardBluePrint.CardType(name)), new Rectangle(0, 0, 128, 128), Color.White);
            //hq2x.Parameters["TextureSize"].SetValue(new Vector2(96, 60));
            s.Draw(sprite, new Rectangle(16, 52, 96, 60), Color.White);
            //s.End();
            //s.Begin(SpriteSortMode.Immediate, BlendState.NonPremultiplied, SamplerState.PointWrap, DepthStencilState.None, RasterizerState.CullNone);
            SpriteFont font = GameEnvironment.ResourceManager.getResource<SpriteFont>("cardfont1");
            float pixelsx = font.MeasureString(name).X;
            float pixelsy = font.MeasureString(name).Y;

            float x = TextBox().X + TextBox().Width / 2;
            float y = TextBox().Y + 4;

            s.DrawString(font, name, new Vector2(x, y), Color.Black, 0, new Vector2(pixelsx / 2, 0), ((float)Card.zoomlevel / 2), SpriteEffects.None, 0);
            s.End();
            s.GraphicsDevice.SetRenderTarget(null);

            Texture2D renderedCard = new Texture2D(s.GraphicsDevice, 128, 128);
            Color[] content = new Color[tex.Width * tex.Height];
            tex.GetData<Color>(content);
            renderedCard.SetData<Color>(content);
            return renderedCard;
        }
        static Texture2D bgGet(string type)
        {
            switch (type)
            {
                case ("Settlement"): return Card.manmade;
                case ("Environmental"):return Card.nature;
                case ("Building"): return Card.building;
                case ("Unit"): return Card.unit;
                default: return Card.unit;
            }
        }
        //{
        //    get
        //    {
        //        if (this is Settlement)
        //            return Card.manmade;
        //        if (this is Environmental)
        //            return Card.nature;
        //        if (this is Building)
        //            return Card.building;
        //        return Card.unit;
        //    }
        //}
        public static Point ImageOffset()
        {
            return new Point((int)(Card.zoomlevel * 8), (int)(Card.zoomlevel * 26));
        }

        public static Rectangle TextBox()
        {
            return new Rectangle((int)(Card.zoomlevel * 8), (int)(Card.zoomlevel * 5), (int)(Card.zoomlevel * 48), (int)(Card.zoomlevel * 24));
        }
    }
    public class CardBluePrint
    {

        private static CardData[] allCards;
        private static CardData[] AllCards { get { if (allCards == null)allCards = GameEnvironment.ResourceManager.getResource<CardData[]>("cardDef"); return allCards; } }
        private static BonusData[] allUnitBonuses;
        private static BonusData[] AllUnitBonuses
        {
            get
            {
                if (allUnitBonuses != null) return allUnitBonuses;
                List<BonusData> genericBonuses = new List<BonusData>();
                foreach (CardData d in AllCards)
                {
                    if (d.unitBonuses != null)
                        foreach (BonusData x in d.unitBonuses)
                            genericBonuses.Add(x);
                }
                allUnitBonuses = genericBonuses.ToArray();
                return allUnitBonuses;
            }
        }
        public static string CardType(string card)
        {
            foreach (CardData d in AllCards)
                if (d.name == card) return d.type;
            return "Unit";
        }
        public static Card MakeCard(string card)
        {
            foreach (CardData d in AllCards)
                if (d.name == card) return Create(d);
            return null;
        }
        public static Card[] GetAllCards()
        {
            int length = AllCards.Length;
            Card[] c = new Card[length];
            for (int i = 0; i < length; i++)
                c[i] = Create(AllCards[i]);
            return c;
        }

        public static Card Create(CardData d)
        {
            Card c;
            switch (d.type)
            {
                case ("Settlement"): c = new Settlement("Cards/" + d.name, d.name, d.food, d.wood, d.metal, d.ap, d.foodcost, d.woodcost, d.metalcost, d.units, d.buildings); break;
                case ("Environmental"): c = new Environmental("Cards/" + d.name, d.name, d.food, d.wood, d.metal, d.ap, d.foodcost, d.woodcost, d.metalcost, d.units, d.buildings); break;
                case ("Building"): c = new Building("Cards/" + d.name, d.name, d.food, d.wood, d.metal, d.ap, d.foodcost, d.woodcost, d.metalcost, d.units, d.buildings); break;
                case ("Unit"): c = new Unit("Cards/" + d.name, d.name, d.food, d.wood, d.metal, d.ap, d.foodcost, d.woodcost, d.metalcost, d.stealth, d.ranged, d.melee, d.health, d.units, d.buildings); break;
                default: c = new Card("Cards/" + d.name, d.name, d.food, d.wood, d.metal, d.ap, d.foodcost, d.woodcost, d.metalcost, d.units, d.buildings); break;
            }
            c.bluePrint = d;
            c.desc = d.desc;
            c.Travelcost = d.travelcost;
            if (d.placeOn != null)
                c.placeChecks = MakeCheck(d.placeOn);

            if (d.placedOnChecks != null)
                c.placedOnChecks = placedOnChecks(d.placedOnChecks).ToList<PlacedOnCheck>();
            if(d.cardBonuses!=null)
                foreach (BonusData bonus in d.cardBonuses)
                    MakeBonus(bonus, c);

            if (c is Unit)
                foreach (BonusData bonus in AllUnitBonuses)
                    MakeBonus(bonus, c);
            return c;
        }
        static PlacedOnCheck[] placedOnChecks(PlacedOnCheckData[] d)
        {
            PlacedOnCheck[] result = new PlacedOnCheck[d.Length];
            for (int i = 0; i < result.Length; i++)
                result[i] = new PlacedOnCheck(MakeCheck(d[i].thisCard), MakeCheck(d[i].otherCard), d[i].mustBothApply);
            return result;
        }
        static CardCheck MakeCheck(CardCheckData d)
        {
            if (d is PlaceCheckData) return MakeCheck(d as PlaceCheckData);
            if (d is IsHasNotData) return MakeCheck(d as IsHasNotData);
            if (d is InRangeCheckData) return MakeCheck(d as InRangeCheckData);
            if (d is MultiCheckData) return MakeCheck(d as MultiCheckData);
            return new CardCheck();
        }
        static CardCheck MakeCheck(PlaceCheckData d)
        {
            return new PlaceCheck(d.target);
        }
        static CardCheck MakeCheck(IsHasNotData d)
        {
            return new IsHasNotCheck(d.target);
        }
        static CardCheck MakeCheck(InRangeCheckData d)
        {
            return new InRangeCheck(d.target, d.range, d.count, d.friendly);
        }
        static CardCheck MakeCheck(MultiCheckData d)
        {
            List<CardCheck> l = new List<CardCheck>();
            foreach (CardCheckData x in d.checks)
                l.Add(MakeCheck(x));
            return new MultiCheck(l.ToArray(), d.all);
        }
        static void MakeBonus(BonusData d, Card c)
        {
            CardBonus b = new CardBonus(MakeCheck(d.condition), c, d.food, d.wood, d.metal, d.ap, d.travelcost, d.stealth, d.ranged, d.melee, d.health);
            c.bonuses.Add(b);
        }
    }
}
