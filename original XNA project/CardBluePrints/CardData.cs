using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework.Content;

namespace CardDataTypes
{
    public class CardData
    {
        public string type;
        public string name, desc;

        [ContentSerializer(Optional = true)] 
        public int food = 0, wood = 0, metal = 0, ap = 0;

        [ContentSerializer(Optional = true)]
        public int foodcost = 0, woodcost = 0, metalcost = 0;

        [ContentSerializer(Optional = true)] 
        public int travelcost = 1;

        [ContentSerializer(Optional = true)]
        public int stealth = 0, ranged = 0, melee = 0, health = 0;

        [ContentSerializer(Optional = true)]
        public int units = 0, buildings = 0;

        [ContentSerializer(Optional = true)]
        public CardCheckData placeOn;

        [ContentSerializer(Optional = true)]
        public PlacedOnCheckData[] placedOnChecks;

        [ContentSerializer(Optional = true)]
        public BonusData[] cardBonuses, unitBonuses;
    }
    public class CardCheckData
    {
    }
    public class PlaceCheckData : CardCheckData
    {
        public string target;
    }
    public class IsHasNotData : CardCheckData
    {
        public string target;
    }
    public class InRangeCheckData : CardCheckData
    {
        public string target;
        [ContentSerializer(Optional = true)]
        public int range = 1, count = 1;
        [ContentSerializer(Optional = true)]
        public bool friendly = true;
    }
    public class MultiCheckData : CardCheckData
    {
        public bool all;
        public CardCheckData[] checks;
    }
    public class PlacedOnCheckData
    {
        public bool mustBothApply;
        public CardCheckData thisCard;
        public CardCheckData otherCard;
    }
    public class BonusData
    {
        public CardCheckData condition;

        [ContentSerializer(Optional = true)]
        public int food = 0, wood = 0, metal = 0, ap = 0;

        [ContentSerializer(Optional = true)]
        public int travelcost = 0;

        [ContentSerializer(Optional = true)]
        public int stealth = 0, ranged = 0, melee = 0, health = 0;
    }
}