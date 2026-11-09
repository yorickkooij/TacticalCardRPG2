using System;
using System.Collections;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement.GameObjects;
using GameManagement;
using GameManagement.Animators;
using TacticalCardRPG.TurnManagement;
using UI;
using GameManagement.UI;
using System.Collections.Generic;
using CardBluePrints;

namespace TacticalCardRPG.Cards
{
    public class Card : SpriteGameObject
    {
        Player owner;
        public CardDataTypes.CardData bluePrint;

        static Effect holo;
        public static Effect Holo { get { if (holo == null)holo = HoloTestMode.PixelFoil(); return holo; } }

        protected int food, wood, metal, ap;
        protected int foodcost, woodcost, metalcost;
        protected int units, buildings;
        public int UnitCapacity
        {
            get
            {
                int x = units;
                if (this is FieldCard)
                {
                    foreach (Card c in (this as FieldCard).Buildings)
                        if (c != null) x += c.units;
                    foreach (Card c in (this as FieldCard).Units)
                        if (c != null) x += c.units;
                    return Math.Max(0, x);
                }
                return x;
            }
        }
        public int BuildingCapacity
        {
            get
            {
                int x = buildings;
                if (this is FieldCard)
                {
                    foreach (Card c in (this as FieldCard).Buildings)
                        if (c != null) x += c.buildings;
                    foreach (Card c in (this as FieldCard).Units)
                        if (c != null) x += c.buildings;
                    return Math.Max(0, x);
                }
                return x;
            }
        }

        private int travelcost;
        public int Travelcost
        {
            get
            {
                int x = travelcost;
                if (this is FieldCard)
                {
                    if (this.travelcost < 0) return this.travelcost;
                    foreach (Card c in (this as FieldCard).Buildings)
                        if(c!=null)x += c.Travelcost;
                    foreach (Card c in (this as FieldCard).Units)
                        if (c != null) x += c.Travelcost;
                    return Math.Max(0, x);
                }
                return x;
            }
            set { travelcost = value; }
        }

        public CardCheck placeChecks;
        public List<PlacedOnCheck> placedOnChecks = new List<PlacedOnCheck>();
        public List<CardBonus> bonuses = new List<CardBonus>();

        public int Food
        {
            get
            {
                int x = food;
                if (this is FieldCard)
                {
                    foreach (Building b in (this as FieldCard).Buildings)
                        if (b != null) x += b.Food;
                    foreach (Unit u in (this as FieldCard).Units)
                        if (u != null) x += u.Food;
                }
                return x;
            }
            set { food = Math.Max(0, value); }
        }
        public int Wood
        {
            get
            {
                int x = wood;
                if (this is FieldCard)
                {
                    foreach (Building b in (this as FieldCard).Buildings)
                        if (b != null) x += b.Wood;
                    foreach (Unit u in (this as FieldCard).Units)
                        if (u != null) x += u.Wood;
                }
                return x;
            }
            set { wood = Math.Max(0, value); }
        }
        public int Metal
        {
            get
            {
                int x = metal;
                if (this is FieldCard)
                {
                    foreach (Building b in (this as FieldCard).Buildings)
                        if (b != null) x += b.Metal;
                    foreach (Unit u in (this as FieldCard).Units)
                        if (u != null) x += u.Metal;
                }
                return x;
            }
            set { metal = Math.Max(0, value); }
        }
        public int AP
        {
            get
            {
                int x = ap;
                if (this is FieldCard)
                {
                    foreach (Building b in (this as FieldCard).Buildings)
                        if (b != null) x += b.AP;
                    foreach (Unit u in (this as FieldCard).Units)
                        if (u != null) x += u.AP;
                }
                return x;
            }
            set { ap = Math.Max(0, value); }
        }

        public int FoodCost { get { return foodcost; } }
        public int WoodCost { get { return woodcost; } }
        public int MetalCost { get { return metalcost; } }

        public string Name, desc;
        public static Texture2D unit,
            manmade, 
            nature, 
            building;
        public float zoomMultiplier = 1;

        //Constants:
        public static int XTileSize = 128;
        public static int YTileSize = 128;
        public static int imageXsize = 96;
        public static int imageYsize = 60;
        public static int spaceBetween = 16;//tilesize/8
        public static float zoomlevel = 2;

        private Texture2D renderedCard;
        public Texture2D getRenderedCard { get { return renderedCard; } }
        public Texture2D getRenderedBack
        {
            get
            {
                if (this is Environmental)
                    return CardsUI.nature;
                else if (this is Settlement)
                    return CardsUI.manmade;
                else if (this is Building)
                    return CardsUI.building;
                else return CardsUI.unit;
            }
        }

        public static void zoom(bool zoomIn,bool spacebetween=true)
        {
            if (zoomIn)
            {
                if (zoomlevel == 4)
                    return;
                XTileSize *= 2;
                YTileSize *= 2;
                imageXsize *= 2;
                imageYsize *= 2;
                zoomlevel *= 2;
            }
            else
            {
                if (!(imageXsize % 2 == 0 && imageYsize % 2 == 0 && XTileSize % 2 == 0 && YTileSize % 2 == 0)) return;
                XTileSize /= 2;
                YTileSize /= 2;
                imageXsize /= 2;
                imageYsize /= 2;
                zoomlevel /= 2;
            }
            if (spacebetween)
            {
                spaceBetween = XTileSize / 8;
            }
            else
                spaceBetween = 0;
        }



        public virtual bool CanDropOn(Card c)
        {
            if (c.placedOnChecks != null)
            {
                bool approved = c.placedOnChecks.Count<1;
                foreach (PlacedOnCheck x in c.placedOnChecks)
                {
                    if (x.Verify(c, this)) approved = true;
                }
                if (!approved) return false;
            }
            if(placeChecks!=null)
                return placeChecks.Verify(c);
            return true;
        }
        public bool canPay()
        {
            return (foodcost <= owner.Food && woodcost <= owner.Wood && metalcost <= owner.Metal);
        }
        public void Pay()
        {
            if (owner == null) return;
            owner.Food -= foodcost;
            owner.Wood -= woodcost;
            owner.Metal -= metalcost;
        }
        public List<CardBonus> RecheckBonuses()
        {
            List<CardBonus> list = new List<CardBonus>();
            foreach (CardBonus b in bonuses)
            {
                if (b.Apply())
                    list.Add(b);
            }
            if (this is FieldCard)
            {
                foreach (Card c in (this as FieldCard).Buildings)
                    if (c != null) list.AddRange(c.RecheckBonuses());
            }
            return list;
        }
        public Card(string assetName, string Name, int food, int wood, int metal, int ap, int foodcost, int woodcost, int metalcost, int units, int buildings)
            :base(assetName,0)
        {
            this.Name = Name;
            this.food = food;
            this.wood = wood;
            this.metal = metal;
            this.ap = ap;
            this.foodcost = foodcost;
            this.woodcost = woodcost;
            this.metalcost = metalcost;
            this.buildings = buildings;
            this.units = units;

            bool female = GameEnvironment.Random.NextDouble() >= .5;
            renderedCard = CardGraphicDictionary.GetCardTexture(Name, female);
            if (female)
            {
                try { this.sprite = GameEnvironment.ResourceManager.getResource<Texture2D>("Cards/" + Name + "_female"); }
                catch { }
            }

        }

        public Player Owner { get { return owner; }
            set
            {
                if (value == null) return;
                this.owner = value;
                RotateTo((float)(Math.PI*2));
                if (this is FieldCard)
                {
                    FieldCard c = this as FieldCard;
                    foreach (Unit u in c.Units) if(u!=null)
                        u.Owner = value;
                    foreach (Building b in c.Buildings) if(b!=null)
                        b.Owner = value;
                }
            }
        }

        public virtual void Draw(SpriteBatch spriteBatch, Vector2 pos)
        {
            float offset = .25f * (zoomlevel - zoomlevel * zoomMultiplier);
            pos += offset * new Vector2(renderedCard.Width, renderedCard.Height);
            Draw(spriteBatch, pos, zoomlevel*zoomMultiplier, rotation);
        }
        public virtual void Draw(SpriteBatch spriteBatch, Vector2 pos, float zoom)
        {
            Draw(spriteBatch, pos, zoom, rotation);
        }
        public virtual void Draw(SpriteBatch spriteBatch, Vector2 pos, float zoom, float rotation)
        {
            Draw(spriteBatch, pos, zoom, rotation, Color.White);
        }
        public virtual void Draw(SpriteBatch spriteBatch, Vector2 pos, float zoom, float rotation, Color color)
        {
            Vector2 origin = new Vector2(renderedCard.Width / 2, renderedCard.Height / 2);
            pos += origin*(zoom/2);

            spriteBatch.Draw(renderedCard, pos, null, color, rotation, origin, zoom/2, SpriteEffects.None, 0);
        }

        public virtual void DrawHolo(SpriteBatch spriteBatch, Vector2 pos, float zoom, float rotation, Color color)
        {
            spriteBatch.End();
            spriteBatch.Begin(SpriteSortMode.Immediate, BlendState.AlphaBlend, SamplerState.PointClamp, DepthStencilState.None, RasterizerState.CullNone, Holo);
            Holo.Parameters["Tex"].SetValue(renderedCard);
            Vector2 origin = new Vector2(renderedCard.Width / 2, renderedCard.Height / 2);
            pos += origin * (zoom / 2);

            Vector2 dist = InputHelper.Get.MPos - pos;
            Vector3 lightDir = new Vector3(dist.X,500,dist.Y);
            lightDir.Normalize();
            Holo.Parameters["LightDirection"].SetValue(lightDir);
            Holo.Parameters["HoloTex"].SetValue(GameEnvironment.ResourceManager.getResource<Texture2D>("Effects/holo texture"));

            spriteBatch.Draw(renderedCard, pos, null, color, rotation, origin, zoom / 2, SpriteEffects.None, 0);
            spriteBatch.End();
            GameEnvironment.SpriteBatchBegin();
        }

        public virtual void Click()
        {
        }
        public Card[] Neighbours()
        {
            return PlayingMode.cardField.CardsNeighbours(this);
        }
        public Card Clone()
        {
            if (bluePrint == null) return null;
            return CardBluePrint.Create(bluePrint);
        }
        
        public Vector2 RotateAboutOrigin(Vector2 point, Vector2 origin, float rotation)
        {
            var u = point - origin; //point relative to origin  

            if (u == Vector2.Zero)
                return point;

            var a = (float)Math.Atan2(u.Y, u.X); //angle relative to origin  
            a += rotation; //rotate  

            //u is now the new point relative to origin  
            u = u.Length() * new Vector2((float)Math.Cos(a), (float)Math.Sin(a));
            return u + origin;
        }

        public void RotateTo(float newRotation)
        {
            float rotation = this.rotation%(float)(Math.PI*2);
            if (newRotation == rotation)
                return;
            float difference = newRotation - rotation;

            new Animator(.8f, Easing.EaseIn(EasingType.Sine), (float x) => this.rotation = rotation + x * difference);
            new Animator(.4f, Easing.EaseOut(EasingType.Sine), (float x) => zoomMultiplier = 1 + x / 3,
                () => new Animator(.4f, Easing.EaseIn(EasingType.Sine), (float x) => zoomMultiplier = 1 + (1 - x) / 3));
        }
        public void ToolTip(Rectangle pos, bool costs)
        {
            WindowObjectTable c = null, r = ResourceTable(), cap = CapacityTable(), u = null;
            if (costs) c = CostsTable();
            if (this is Unit) u = (this as Unit).StatsTable();

            WindowObject[,] t = new WindowObject[2, 2];
            int counter = 0;
            foreach(WindowObjectTable table in (this is Unit)?new WindowObjectTable[]{u, new WindowObject[]{c, r, cap}.makeTable()}
                :new WindowObjectTable[]{u, c, r, cap})
            {
                if (table != null)
                {
                    table.alignment = WindowObjectTable.Alignment.MidTop;
                    t[counter / 2, counter % 2] = table;
                    counter++;
                }
            }
            WindowObjectTable x = t.makeTable(WindowObjectTable.Alignment.MidTop);
            x.alignment = WindowObjectTable.Alignment.MidTop;
            new Tooltip(x, pos);
        }

        public WindowObjectTable CostsTable()
        {
            if (FoodCost + WoodCost + MetalCost > 0)
            {
                List<WindowObject> clist = new List<WindowObject>();
                clist.Add(new TextWindowObject("Costs:"));
                if (FoodCost > 0) clist.Add(new WindowObjectTable(new WindowObject[,] { { new ImageWindowObject("icon_food", 1), new TextWindowObject(": " + FoodCost) } }));
                if (WoodCost > 0) clist.Add(new WindowObjectTable(new WindowObject[,] { { new ImageWindowObject("icon_wood", 1), new TextWindowObject(": " + WoodCost) } }));
                if (MetalCost > 0) clist.Add(new WindowObjectTable(new WindowObject[,] { { new ImageWindowObject("icon_metal", 1), new TextWindowObject(": " + MetalCost) } }));
                return clist.ToArray().makeTable();
            }
            return null;
        }
        public WindowObjectTable ResourceTable()
        {
            if (Wood + Food + Metal + AP > 0)
            {
                List<WindowObject> l = new List<WindowObject>();
                l.Add(new TextWindowObject("Resources:"));
                if (Food > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_food", 1), new TextWindowObject(": " + Food) }).makeTable(false));
                if (Wood > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_wood", 1), new TextWindowObject(": " + Wood) }).makeTable(false));
                if (Metal > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_metal", 1), new TextWindowObject(": " + Metal) }).makeTable(false));
                if (AP > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_ap", 1), new TextWindowObject(": " + AP) }).makeTable(false));
                return l.ToArray().makeTable();
            }
            return null;
        }
        public WindowObjectTable CapacityTable()
        {
            if (BuildingCapacity + UnitCapacity > 0)
            {
                List<WindowObject> l = new List<WindowObject>();
                l.Add(new TextWindowObject(this is FieldCard ? "Capacity:" : " Bonus\nCapacity:"));
                if (BuildingCapacity > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_buildings", 1), new TextWindowObject(": " + BuildingCapacity) }).makeTable(false));
                if (UnitCapacity > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_units", 1), new TextWindowObject(": " + UnitCapacity) }).makeTable(false));
                return l.ToArray().makeTable();
            }
            return null;
        }

        public int Rank
        {
            get
            {
                if (this is Settlement) return 0;
                if (this is FieldCard) return 1;
                if (this is Unit) return 2;
                if (this is Building) return 3;
                return 4;
            }
        }
    }
}
