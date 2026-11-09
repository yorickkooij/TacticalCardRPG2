using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Input;
using GameManagement;
using Microsoft.Xna.Framework.Graphics;
using TacticalCardRPG.CardManagement;
using TacticalCardRPG.Cards;
using GameManagement.GameObjects;
using TacticalCardRPG.UI.CreationMode;
using UI;

namespace TacticalCardRPG.UI
{
    class CardCreateWindow:Window
    {

        WindowTypeBar name, desc, imagename;
        PlusMinus buildings, units;
        DropDownMenu TypeWindow;
        StatsEditor stateditor;


        public CardCreateWindow(Rectangle pos, CardData card)
            : base(Settings.standardWindowSettings,pos)
        {
            SpriteFont font = GameEnvironment.ResourceManager.getResource<SpriteFont>("cardfont1");
            settings.draggable = false;

            name = new WindowTypeBar();
            desc = new WindowTypeBar();
            imagename = new WindowTypeBar();
            stateditor = new StatsEditor();

            buildings = new PlusMinus(96);
            units = new PlusMinus(96);
            TypeWindow = new DropDownMenu(new string[]{"None","Environment","Settlement","Building","Unit"});
            WindowObject[,] objects = new WindowObject[8, 2]
            {
                {new TextWindowObject("Name: "),name},
                {new TextWindowObject("Description: "),desc},
                {new TextWindowObject("Image Name: "),imagename},
                {new TextWindowObject("Max Amount of buildings: "),buildings},
                {new TextWindowObject("Max Amount of units: "),units},
                {new TextWindowObject("Card Type:  "),TypeWindow},
                {new TextWindowObject("\nA Units stats. Blue is Stealth, Red is Melee and Green is Ranged. "),null},
                {stateditor,null}
            };
            this.SetObjects(objects);

            if (card != null)
            {
                SetCard(card);
            }
        }
        public void SetCard(CardData data)
        {
            name.search = data.Name;
            imagename.search = data.GetImageName();
            TypeWindow.SetActive(data.GetType());
            desc.search = data.Description;
            buildings.Value = data.GetMaxBuildings();
            units.Value = data.GetMaxUnits();
            stateditor.stats = data.stats;
        }
        public CardData GetCard()
        {
            CardData result = new CardData(name.search, imagename.search, TypeWindowType());
            result.Description = desc.search;
            result.stats = stateditor.stats;
            result.maxBuildings = buildings.Value;
            result.maxunits = units.Value;

            return result;
        }
        CardData.CardType TypeWindowType()
        {
            switch (TypeWindow.Choice())
            {
                case ("Environment"): { return CardData.CardType.Environment; }
                case ("Settlement"): { return CardData.CardType.Settlement; }
                case ("Building"): { return CardData.CardType.Building; }
                case ("Unit"): { return CardData.CardType.Unit; }
                default: { return CardData.CardType.None; }
            }
        }
    }

}
